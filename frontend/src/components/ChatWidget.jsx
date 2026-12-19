import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  MessageCircle, X, Send, Mic, Volume2, VolumeX, Headset, Loader2, Sparkles, AudioLines,
} from 'lucide-react'
import api, { errMsg, imgUrl } from '../api'
import { formatPrice } from './ui/display'
import { cn } from '../lib/utils'

const SESSION_KEY = 'chat.sessionId'
const CHIPS = ['dam koto?', 'boi lagbe', 'new arrival ki ki ache', 'Talk to agent']

const getSessionId = () => {
  let id = localStorage.getItem(SESSION_KEY)
  if (!id) {
    id = crypto.randomUUID()
    localStorage.setItem(SESSION_KEY, id)
  }
  return id
}

const ProductChips = ({ products }) =>
  products?.length ? (
    <div className="mt-2 flex gap-2 overflow-x-auto pb-1 no-scrollbar">
      {products.map((p) => (
        <Link
          key={p._id}
          to={p.url}
          className="flex w-32 shrink-0 items-center gap-2 rounded-xl border border-line bg-surface p-1.5 transition-colors hover:border-primary"
        >
          <span className="size-10 shrink-0 overflow-hidden rounded-lg bg-subtle">
            {p.image && <img src={imgUrl(p.image, 80)} alt="" className="size-full object-cover" loading="lazy" />}
          </span>
          <span className="min-w-0">
            <span className="block truncate text-[11px] font-medium leading-tight">{p.name}</span>
            <span className="block text-[11px] font-semibold text-primary-ink">{formatPrice(p.price)}</span>
          </span>
        </Link>
      ))}
    </div>
  ) : null

const Bubble = ({ m }) => {
  if (m.sender === 'system')
    return <div className="mx-auto my-1 w-fit rounded-full bg-subtle px-3 py-1 text-[11px] font-medium text-ink-2">{m.text}</div>
  const mine = m.sender === 'user'
  const agent = m.sender === 'admin'
  return (
    <div className={cn('flex', mine ? 'justify-end' : 'justify-start')}>
      <div
        className={cn(
          'max-w-[85%] rounded-2xl px-3.5 py-2 text-[13px] leading-relaxed',
          mine
            ? 'rounded-br-md bg-primary text-white'
            : agent
              ? 'rounded-bl-md border border-primary/30 bg-primary-soft text-ink'
              : 'rounded-bl-md border border-line bg-subtle text-ink'
        )}
      >
        {agent && <div className="mb-0.5 flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-primary-ink"><Headset className="size-3" /> Agent</div>}
        <div className="whitespace-pre-wrap">{m.text}</div>
        {m.sender === 'bot' && <ProductChips products={m.products} />}
      </div>
    </div>
  )
}

export default function ChatWidget() {
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState([])
  const [status, setStatus] = useState('bot')
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [showHandoff, setShowHandoff] = useState(false)
  const [handoff, setHandoff] = useState({ name: '', phone: '' })
  const [speaking, setSpeaking] = useState(false)
  const [listening, setListening] = useState(false)
  const [voiceMode, setVoiceMode] = useState(false)
  const [micError, setMicError] = useState('')
  const listRef = useRef(null)
  const recRef = useRef(null)
  const transcriptRef = useRef('')
  const sessionId = useRef(getSessionId())
  const lastSpoken = useRef('')
  const openRef = useRef(false)
  const busyRef = useRef(false)
  const voiceModeRef = useRef(false)
  const startRecRef = useRef(null)

  openRef.current = open
  busyRef.current = busy
  voiceModeRef.current = voiceMode

  const scrollDown = () => requestAnimationFrame(() => { if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight })

  const mergeMessages = (incoming) => {
    setMessages((prev) => {
      const seen = new Set(prev.map((m) => m._id))
      const fresh = incoming.filter((m) => !seen.has(m._id))
      if (!fresh.length) return prev
      return [...prev.filter((m) => !String(m._id).startsWith('tmp-')), ...fresh]
    })
  }

  const loadSession = async () => {
    try {
      const { data } = await api.get(`/chat/session/${sessionId.current}`, { silent: true })
      setStatus(data.status || 'bot')
      mergeMessages(data.messages || [])
      return data
    } catch { /* ignore */ }
    return null
  }

  // Open → load history; poll for agent replies / new messages
  useEffect(() => {
    if (!open) return
    loadSession()
    const t = setInterval(loadSession, 5000)
    return () => clearInterval(t)
  }, [open])

  // Read the latest bot reply aloud when speaker is on
  useEffect(() => {
    if (!speaking || !open || !('speechSynthesis' in window)) return
    const last = [...messages].reverse().find((m) => m.sender === 'bot')
    if (!last || last._id === lastSpoken.current) return
    lastSpoken.current = last._id
    speechSynthesis.cancel()
    const u = new SpeechSynthesisUtterance(last.text)
    u.lang = /[\u0980-\u09FF]/.test(last.text) ? 'bn-BD' : 'en-US'
    u.onend = () => { if (voiceModeRef.current && openRef.current) startRecRef.current?.() }
    speechSynthesis.speak(u)
  }, [messages, speaking, open])

  useEffect(() => () => { recRef.current?.stop?.(); speechSynthesis?.cancel?.() }, [])

  const send = async (text) => {
    const msg = (text ?? input).trim()
    if (!msg || busyRef.current) return
    setInput('')
    transcriptRef.current = ''
    setBusy(true)
    setMessages((p) => [...p, { _id: 'tmp-' + Date.now(), sender: 'user', text: msg, createdAt: new Date().toISOString() }])
    scrollDown()
    try {
      const { data } = await api.post('/chat/message', { sessionId: sessionId.current, text: msg }, { silent: true, timeout: 90000 })
      setStatus(data.status)
      await loadSession()
      if (/agent/i.test(msg) && data.status === 'bot') setShowHandoff(true)
    } catch (e) {
      setMessages((p) => [...p.filter((m) => !String(m._id).startsWith('tmp-')), { _id: 'err-' + Date.now(), sender: 'system', text: errMsg(e, 'Message pathano jay ni. Abar try korun.') }])
    } finally {
      setBusy(false)
      scrollDown()
    }
  }

  const submitHandoff = async () => {
    if (!handoff.name.trim() || !handoff.phone.trim() || busy) return
    setBusy(true)
    try {
      const { data } = await api.post('/chat/handoff', { sessionId: sessionId.current, ...handoff }, { silent: true })
      setStatus(data.status)
      setShowHandoff(false)
      setMessages((p) => [...p, { _id: 'sys-' + Date.now(), sender: 'system', text: '✅ Agent er request peyechi — shighri-i apnar sathe connect hobo. Ei window ta open rekhe din.' }])
      loadSession()
    } catch (e) {
      setMessages((p) => [...p, { _id: 'err-' + Date.now(), sender: 'system', text: errMsg(e, 'Details save hoy ni. Phone number thik ache kina check korun.') }])
    } finally {
      setBusy(false)
      scrollDown()
    }
  }

  const startListening = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SR) {
      setMicError('Ei browser e voice input support kore na — type kore likhun.')
      return
    }
    if (listening || recRef.current) return
    setMicError('')
    transcriptRef.current = ''
    const rec = new SR()
    rec.lang = 'bn-BD'
    rec.interimResults = true
    rec.continuous = false
    rec.onresult = (e) => {
      let txt = ''
      for (const r of e.results) txt += r[0].transcript
      transcriptRef.current = txt
      setInput(txt)
    }
    rec.onend = () => {
      setListening(false)
      recRef.current = null
      const txt = transcriptRef.current.trim()
      transcriptRef.current = ''
      // Voice input auto-sends once speech ends
      if (txt) send(txt)
    }
    rec.onerror = (e) => {
      setListening(false)
      recRef.current = null
      if (e.error !== 'aborted')
        setMicError(e.error === 'not-allowed' ? 'Mic permission lagbe — browser e allow korun.' : 'Voice bujha jay ni, abar try korun.')
    }
    recRef.current = rec
    try {
      rec.start()
      setListening(true)
    } catch {
      recRef.current = null
    }
  }
  startRecRef.current = startListening

  const stopListening = () => {
    recRef.current?.stop()
  }

  const toggleVoiceMode = () => {
    const next = !voiceMode
    setVoiceMode(next)
    if (next) {
      setSpeaking(true)
      setMicError('')
      if (open) startListening()
    } else {
      speechSynthesis?.cancel()
      stopListening()
    }
  }

  // Voice mode: after the bot finishes speaking, open the mic again automatically
  useEffect(() => {
    if (!voiceMode || !open || busy || listening || showHandoff) return
    const last = messages[messages.length - 1]
    if (!last || last.sender !== 'bot') return
    const t = setInterval(() => {
      if (!speechSynthesis.speaking && !busyRef.current) {
        clearInterval(t)
        startRecRef.current?.()
      }
    }, 600)
    return () => clearInterval(t)
  }, [voiceMode, open, busy, listening, messages, showHandoff])

  const waiting = status === 'waiting_for_agent' || status === 'live_agent'
  const canChips = messages.filter((m) => m.sender !== 'system').length <= 1

  return (
    <>
      {open && (
        <div className="fixed inset-x-3 bottom-20 z-[70] flex h-[min(600px,72dvh)] flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-2xl sm:inset-x-auto sm:bottom-24 sm:right-5 sm:w-[400px]">
          {/* header */}
          <div className="flex items-center gap-3 border-b border-line bg-gradient-to-r from-primary to-primary-dark px-4 py-3 text-white">
            <span className="relative grid size-9 place-items-center rounded-full bg-white/20">
              {busy ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />}
              {listening && <span className="absolute inset-0 animate-ping rounded-full bg-white/30" />}
            </span>
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-semibold">ShopBD Assistant</div>
              <div className="truncate text-[11px] text-white/80">
                {listening ? 'Shunteschi… bolun' : status === 'live_agent' ? 'Agent ekhon live' : status === 'waiting_for_agent' ? 'Agent er reply er jonne wait korchen' : voiceMode ? 'Voice mode — kotha bollei hobe' : 'AI — Bangla, English, Banglish'}
              </div>
            </div>
            <button
              onClick={toggleVoiceMode}
              aria-label="Voice conversation mode"
              title="Voice conversation — speak and hear replies"
              className={cn('grid size-8 place-items-center rounded-full transition-colors', voiceMode ? 'bg-white text-primary-dark' : 'bg-white/15 hover:bg-white/25')}
            >
              <AudioLines className="size-4" />
            </button>
            <button
              onClick={() => setSpeaking((s) => !s)}
              aria-label="Read replies aloud"
              title={speaking ? 'Voice off' : 'Voice on'}
              className={cn('grid size-8 place-items-center rounded-full transition-colors', speaking ? 'bg-white text-primary-dark' : 'bg-white/15 hover:bg-white/25')}
            >
              {speaking ? <Volume2 className="size-4" /> : <VolumeX className="size-4" />}
            </button>
            <button onClick={() => setOpen(false)} aria-label="Close chat" className="grid size-8 place-items-center rounded-full bg-white/15 transition-colors hover:bg-white/25">
              <X className="size-4" />
            </button>
          </div>

          {/* messages */}
          <div ref={listRef} className="flex-1 space-y-2.5 overflow-y-auto bg-canvas p-3">
            {messages.length === 0 && (
              <div className="flex h-full flex-col items-center justify-center gap-2 text-center">
                <span className="grid size-12 place-items-center rounded-full bg-primary-soft text-primary-ink"><MessageCircle className="size-5" /></span>
                <p className="text-sm font-semibold">Hi! Ami ShopBD er assistant.</p>
                <p className="max-w-[260px] text-xs text-ink-2">Price janen, product khuzen — likhun ba <b>voice e bolun</b>. Ba agent er sathe kotha bolun.</p>
                <button
                  onClick={toggleVoiceMode}
                  className="mt-1 inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-xs font-semibold text-white transition-transform hover:scale-105"
                >
                  <AudioLines className="size-3.5" /> Try voice mode
                </button>
              </div>
            )}
            {messages.map((m) => <Bubble key={m._id} m={m} />)}
            {busy && (
              <div className="flex justify-start">
                <div className="flex items-center gap-1 rounded-2xl rounded-bl-md border border-line bg-subtle px-3.5 py-3">
                  {[0, 1, 2].map((i) => <span key={i} className="size-1.5 animate-bounce rounded-full bg-ink-3" style={{ animationDelay: `${i * 0.15}s` }} />)}
                </div>
              </div>
            )}
          </div>

          {/* handoff form */}
          {showHandoff && (
            <div className="border-t border-line bg-surface p-3">
              <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold"><Headset className="size-3.5 text-primary-ink" /> Agent er sathe kotha bolte — details din</div>
              <div className="grid gap-2">
                <input
                  value={handoff.name}
                  onChange={(e) => setHandoff((h) => ({ ...h, name: e.target.value }))}
                  placeholder="Apnar naam"
                  className="h-10 rounded-xl border border-line bg-canvas px-3 text-sm outline-none focus:border-primary"
                />
                <input
                  value={handoff.phone}
                  onChange={(e) => setHandoff((h) => ({ ...h, phone: e.target.value }))}
                  placeholder="Phone number (01XXXXXXXXX)"
                  inputMode="tel"
                  className="h-10 rounded-xl border border-line bg-canvas px-3 text-sm outline-none focus:border-primary"
                />
                <button
                  onClick={submitHandoff}
                  disabled={busy || !handoff.name.trim() || !handoff.phone.trim()}
                  className="h-10 rounded-xl bg-primary text-sm font-semibold text-white transition-colors hover:bg-primary-dark disabled:opacity-50"
                >
                  Connect with agent
                </button>
              </div>
            </div>
          )}

          {/* chips */}
          {canChips && !showHandoff && !waiting && !voiceMode && (
            <div className="no-scrollbar flex gap-2 overflow-x-auto border-t border-line px-3 py-2">
              {CHIPS.map((c) => (
                <button
                  key={c}
                  onClick={() => (c === 'Talk to agent' ? setShowHandoff(true) : send(c))}
                  className="shrink-0 rounded-full border border-line bg-surface px-3 py-1.5 text-[12px] font-medium text-ink-2 transition-colors hover:border-primary hover:text-primary-ink"
                >
                  {c}
                </button>
              ))}
            </div>
          )}
          {waiting && (
            <div className="border-t border-line bg-primary-soft px-3 py-2 text-center text-[12px] font-medium text-primary-ink">
              Agent er reply er jonne wait korchen — ei window ta open rekhe thakben.
            </div>
          )}

          {/* input */}
          {!showHandoff && (
            <div className="border-t border-line p-2.5">
              {micError && <div className="mb-1.5 text-[11px] text-red-500">{micError}</div>}
              <div className="flex items-center gap-2">
                <button
                  onClick={listening ? stopListening : startListening}
                  aria-label={listening ? 'Stop voice input' : 'Voice input — speaks and auto-sends'}
                  title="Kotha bolun — ses hole nijei pathiye dibe"
                  className={cn('grid size-10 shrink-0 place-items-center rounded-full border transition-colors', listening ? 'border-primary bg-primary-soft text-primary-ink' : 'border-line text-ink-2 hover:border-primary')}
                >
                  {listening ? (
                    <span className="voice-eq"><span /><span /><span /><span /></span>
                  ) : (
                    <Mic className="size-4" />
                  )}
                </button>
                <input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && send()}
                  placeholder={listening ? 'Shunteschi… (ses hole auto-send)' : waiting ? 'Agent ke message likhun…' : 'Message likhun ba bolun…'}
                  className="h-10 min-w-0 flex-1 rounded-full border border-line bg-canvas px-4 text-sm outline-none focus:border-primary"
                />
                <button
                  onClick={() => send()}
                  disabled={busy || !input.trim()}
                  aria-label="Send"
                  className="grid size-10 shrink-0 place-items-center rounded-full bg-primary text-white transition-colors hover:bg-primary-dark disabled:opacity-50"
                >
                  <Send className="size-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* floating button */}
      <button
        onClick={() => setOpen((o) => !o)}
        aria-label={open ? 'Close chat' : 'Open chat'}
        className="fixed bottom-20 right-4 z-[70] grid size-14 place-items-center rounded-full bg-gradient-to-br from-primary to-primary-dark text-white shadow-lg transition-transform hover:scale-105 sm:bottom-6 sm:right-6"
      >
        {open ? <X className="size-6" /> : <MessageCircle className="size-6" />}
        {!open && <span className="absolute -right-0.5 -top-0.5 size-3.5 rounded-full border-2 border-surface bg-primary" />}
      </button>
    </>
  )
}
