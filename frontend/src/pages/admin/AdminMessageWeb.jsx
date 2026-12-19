import { useCallback, useEffect, useRef, useState } from 'react'
import api, { errMsg } from '../../api'
import { PageHeader, ErrorState, TableSkeleton, FilterPills, timeAgo } from '../../components/admin/kit'
import { Button } from '../../components/ui/button'
import { Badge } from '../../components/ui/badge'
import { MessageCircle, Send, PhoneCall, XCircle } from 'lucide-react'
import { cn } from '../../lib/utils'

const STATUS_META = {
  bot: { label: 'AI', cls: 'bg-subtle text-ink-2' },
  waiting_for_agent: { label: 'Waiting', cls: 'bg-warning-soft text-warning' },
  live_agent: { label: 'Live', cls: 'bg-primary-soft text-primary-ink' },
  closed: { label: 'Closed', cls: 'bg-subtle text-ink-3' },
}

function ThreadList({ threads, active, onSelect }) {
  if (!threads.length) return <div className="p-6 text-center text-sm text-ink-2">No conversations yet.</div>
  return threads.map((t) => {
    const name = t.visitorName || t.lead?.name || 'Visitor'
    const st = STATUS_META[t.status] || STATUS_META.bot
    return (
      <button
        key={t._id}
        onClick={() => onSelect(t)}
        className={cn(
          'flex w-full items-start gap-3 border-b border-line px-4 py-3 text-left transition-colors hover:bg-subtle/60',
          active === t._id && 'bg-primary-soft/60'
        )}
      >
        <span className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-full bg-surface text-ink-2 ring-1 ring-line">
          <MessageCircle className="size-4" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2">
            <span className="truncate text-sm font-semibold">{name}</span>
            {t.unreadAdmin > 0 && <span className="size-2 shrink-0 rounded-full bg-primary" />}
          </span>
          <span className="mt-0.5 block truncate text-xs text-ink-3">
            {t.lastMessage ? `${t.lastMessage.sender === 'user' ? '👤' : t.lastMessage.sender === 'admin' ? '🧑‍💼' : '🤖'} ${t.lastMessage.text}` : 'No messages'}
          </span>
          <span className="mt-1 flex items-center gap-2 text-[10px] text-ink-3">
            <Badge className={cn('px-1.5 py-0 text-[10px]', st.cls)}>{st.label}</Badge>
            {t.visitorPhone || t.lead?.phone ? `· ${t.visitorPhone || t.lead?.phone}` : ''}
            <span className="ml-auto">{timeAgo(t.lastMessageAt || t.updatedAt)}</span>
          </span>
        </span>
      </button>
    )
  })
}

function MessagePane({ threadId, onClose, onReply }) {
  const [data, setData] = useState(null)
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const listRef = useRef(null)

  const load = useCallback(async () => {
    try {
      const { data: d } = await api.get(`/admin/chat/threads/${threadId}`, { silent: true })
      setData(d)
    } catch { /* keep old */ }
  }, [threadId])

  useEffect(() => {
    setData(null)
    load()
    const t = setInterval(load, 4000)
    return () => clearInterval(t)
  }, [load])

  useEffect(() => {
    if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight
  }, [data?.messages?.length])

  const reply = async () => {
    const msg = text.trim()
    if (!msg || busy) return
    setBusy(true)
    try {
      await api.post(`/admin/chat/threads/${threadId}/reply`, { text: msg }, { silent: true })
      setText('')
      load()
      onReply?.()
    } catch (e) {
      alert(errMsg(e))
    } finally {
      setBusy(false)
    }
  }

  const close = async () => {
    try { await api.post(`/admin/chat/threads/${threadId}/close`, {}, { silent: true }); onClose?.() } catch { /* ignore */ }
  }

  const session = data?.session
  const st = STATUS_META[session?.status] || STATUS_META.bot

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex items-center gap-3 border-b border-line px-4 py-3">
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-semibold">{session?.visitorName || session?.lead?.name || 'Visitor'}</div>
          <div className="text-xs text-ink-3">{session?.visitorPhone || session?.lead?.phone || session?.sessionId}</div>
        </div>
        <Badge className={cn('px-2 py-0.5', st.cls)}>{st.label}</Badge>
        {session?.status !== 'closed' && (
          <Button variant="outline" size="sm" onClick={close}><XCircle className="size-3.5" /> Close</Button>
        )}
      </div>

      <div ref={listRef} className="flex-1 space-y-2 overflow-y-auto bg-canvas p-4">
        {!data && <TableSkeleton rows={5} cols={1} />}
        {data?.messages.map((m) => {
          const mine = m.sender === 'admin'
          if (m.sender === 'system')
            return <div key={m._id} className="mx-auto w-fit rounded-full bg-subtle px-3 py-1 text-[11px] font-medium text-ink-2">{m.text}</div>
          return (
            <div key={m._id} className={cn('flex', mine ? 'justify-end' : 'justify-start')}>
              <div className={cn(
                'max-w-[80%] rounded-2xl px-3.5 py-2 text-[13px] leading-relaxed',
                mine ? 'rounded-br-md bg-ink text-white' : m.sender === 'bot' ? 'rounded-bl-md border border-line bg-surface text-ink' : 'rounded-bl-md bg-primary-soft text-ink'
              )}>
                {m.sender === 'bot' && <div className="mb-0.5 text-[10px] font-bold uppercase tracking-wide text-primary-ink">AI</div>}
                {m.sender === 'admin' && <div className="mb-0.5 text-[10px] font-bold uppercase tracking-wide text-white/70">You</div>}
                <div className="whitespace-pre-wrap">{m.text}</div>
              </div>
            </div>
          )
        })}
      </div>

      {session?.status !== 'closed' ? (
        <div className="flex items-center gap-2 border-t border-line p-3">
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && reply()}
            placeholder="Reply to customer…"
            className="h-10 min-w-0 flex-1 rounded-xl border border-line bg-surface px-3 text-sm outline-none focus:border-primary"
          />
          <Button onClick={reply} disabled={busy || !text.trim()} size="sm" className="h-10"><Send className="size-4" /></Button>
        </div>
      ) : (
        <div className="border-t border-line p-3 text-center text-xs text-ink-3">This conversation is closed.</div>
      )}
    </div>
  )
}

function LeadsTab({ refreshKey }) {
  const [leads, setLeads] = useState(null)
  const [status, setStatus] = useState('')
  const [openThread, setOpenThread] = useState(null)

  const load = useCallback(async () => {
    try {
      const { data } = await api.get('/admin/chat/leads', { params: status ? { status } : {}, silent: true })
      setLeads(data)
    } catch { setLeads([]) }
  }, [status])

  useEffect(() => { load() }, [load, refreshKey])

  const setLeadStatus = async (id, s) => {
    await api.patch(`/admin/chat/leads/${id}`, { status: s }, { silent: true }).catch(() => {})
    load()
  }

  const openSession = async (sessionId) => {
    try {
      const { data } = await api.get('/admin/chat/threads', { silent: true })
      const t = data.find((x) => x.sessionId === sessionId || String(x._id) === String(sessionId))
      if (t) setOpenThread(t._id)
    } catch { /* ignore */ }
  }

  if (!leads) return <TableSkeleton rows={6} cols={4} />
  return (
    <div>
      <div className="mb-4">
        <FilterPills
          value={status}
          onChange={setStatus}
          options={[{ value: '', label: 'All' }, { value: 'new', label: 'New' }, { value: 'contacted', label: 'Contacted' }, { value: 'resolved', label: 'Resolved' }]}
        />
      </div>
      {!leads.length ? (
        <div className="rounded-2xl border border-dashed border-line p-10 text-center text-sm text-ink-2">No agent requests yet.</div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-line">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="bg-subtle/60 text-left text-xs uppercase tracking-wide text-ink-3">
              <tr><th className="px-4 py-3">Name</th><th className="px-4 py-3">Phone</th><th className="px-4 py-3">Initial query</th><th className="px-4 py-3">Time</th><th className="px-4 py-3">Status</th><th className="px-4 py-3" /></tr>
            </thead>
            <tbody>
              {leads.map((l) => (
                <tr key={l._id} className="border-t border-line">
                  <td className="px-4 py-3 font-medium">{l.name}</td>
                  <td className="px-4 py-3 tabular-nums">{l.phone}</td>
                  <td className="max-w-[220px] truncate px-4 py-3 text-ink-2">{l.query || '—'}</td>
                  <td className="px-4 py-3 text-ink-3">{timeAgo(l.createdAt)}</td>
                  <td className="px-4 py-3">
                    <select
                      value={l.status}
                      onChange={(e) => setLeadStatus(l._id, e.target.value)}
                      className="h-8 rounded-lg border border-line bg-surface px-2 text-xs font-medium outline-none"
                    >
                      <option value="new">New</option>
                      <option value="contacted">Contacted</option>
                      <option value="resolved">Resolved</option>
                    </select>
                  </td>
                  <td className="px-4 py-3 text-right">
                    {l.session && (
                      <Button variant="ghost" size="sm" onClick={() => openSession(l.session._id)}>
                        <MessageCircle className="size-3.5" /> Chat
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {openThread && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={() => setOpenThread(null)}>
          <div className="flex h-[70dvh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-surface shadow-xl" onClick={(e) => e.stopPropagation()}>
            <MessagePane threadId={openThread} onClose={() => setOpenThread(null)} />
          </div>
        </div>
      )}
    </div>
  )
}

export default function AdminMessageWeb() {
  const [tab, setTab] = useState('chats')
  const [threads, setThreads] = useState(null)
  const [active, setActive] = useState(null)
  const [error, setError] = useState('')
  const [leadsVersion, setLeadsVersion] = useState(0)

  const loadThreads = useCallback(async () => {
    try {
      const { data } = await api.get('/admin/chat/threads', { silent: true })
      setThreads(data)
      setError('')
    } catch (e) {
      setError(errMsg(e))
    }
  }, [])

  useEffect(() => {
    loadThreads()
    const t = setInterval(loadThreads, 6000)
    return () => clearInterval(t)
  }, [loadThreads])

  return (
    <div className="flex h-[calc(100dvh-180px)] min-h-[480px] flex-col">
      <PageHeader
        title="Message Web"
        description="Live chat with customers and agent handoff requests"
        actions={
          <div className="flex items-center gap-2">
            <FilterPills
              value={tab}
              onChange={setTab}
              options={[
                { value: 'chats', label: <span className="inline-flex items-center gap-1"><MessageCircle className="size-3.5" /> Chats</span> },
                { value: 'leads', label: <span className="inline-flex items-center gap-1"><PhoneCall className="size-3.5" /> Agent Requests</span> },
              ]}
            />
          </div>
        }
      />
      {error && <ErrorState message={error} onRetry={loadThreads} />}
      {tab === 'chats' ? (
        <div className="mt-4 flex min-h-0 flex-1 overflow-hidden rounded-2xl border border-line bg-surface">
          <div className="no-scrollbar w-full shrink-0 overflow-y-auto border-r border-line sm:w-[320px]">
            {threads === null ? <TableSkeleton rows={8} cols={1} /> : <ThreadList threads={threads} active={active} onSelect={(t) => setActive(t._id)} />}
          </div>
          <div className="hidden min-w-0 flex-1 flex-col sm:flex">
            {active ? (
              <MessagePane threadId={active} onReply={() => { loadThreads(); setLeadsVersion((v) => v + 1) }} onClose={() => setActive(null)} />
            ) : (
              <div className="grid flex-1 place-items-center text-sm text-ink-3">Select a conversation</div>
            )}
          </div>
          {/* mobile: thread opens full-screen */}
          {active && (
            <div className="fixed inset-0 z-50 flex flex-col bg-surface sm:hidden">
              <MessagePane threadId={active} onReply={() => loadThreads()} onClose={() => setActive(null)} />
            </div>
          )}
        </div>
      ) : (
        <div className="mt-4 min-h-0 flex-1 overflow-y-auto">
          <LeadsTab refreshKey={leadsVersion} />
        </div>
      )}
    </div>
  )
}
