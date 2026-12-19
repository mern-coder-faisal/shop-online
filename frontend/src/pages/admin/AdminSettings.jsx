import { useEffect, useMemo, useState } from 'react'
import { NavLink, useParams } from 'react-router-dom'
import { ArrowUp, ArrowDown, Plus, Trash2, ExternalLink } from 'lucide-react'
import api, { errMsg } from '../../api'
import { useStore, DEFAULT_SITE } from '../../context/StoreContext'
import { Button } from '../../components/ui/button'
import { Input, Field } from '../../components/ui/input'
import { Textarea } from '../../components/ui/textarea'
import { Skeleton, Switch } from '../../components/ui/misc'
import { SectionCard, ErrorState, useUnsavedGuard } from '../../components/admin/kit'
import ImageUploadField from '../../components/admin/ImageUploadField'
import { cn } from '../../lib/utils'

const TABS = [
  ['general', 'General'],
  ['announcement', 'Announcement bar'],
  ['contact', 'Contact & social'],
  ['delivery', 'Delivery & payments'],
  ['courier', 'Courier'],
  ['homepage', 'Home page'],
  ['pages', 'Footer & pages'],
  ['tracking', 'Tracking'],
]

const SECTION_LABELS = {
  hero: ['Banner slider', 'Your banners with the category list beside them'],
  categories: ['Shop by category', 'Category tiles'],
  books: ['Books', 'Book sub-categories with their latest titles'],
  deals: ['Hot deals', 'Products with a sale price, on a dark panel'],
  featured: ['Featured', 'Products marked as featured'],
  promise: ['Store promises', 'Cash on delivery, returns and other reasons to buy'],
  new: ['New arrivals', 'Products marked as new'],
  popular: ['Best sellers', 'Most sold products, ranked'],
  departments: ['Category rows', 'Best sellers from your top categories'],
}

// Deep set by "a.b.c"
const setIn = (obj, path, value) => {
  const keys = path.split('.')
  const out = { ...obj }
  let cur = out
  keys.slice(0, -1).forEach((k) => { cur[k] = { ...(cur[k] || {}) }; cur = cur[k] })
  cur[keys.at(-1)] = value
  return out
}
const getIn = (obj, path) => path.split('.').reduce((o, k) => (o == null ? o : o[k]), obj)

function Row({ children, className }) {
  return <div className={cn('grid gap-4 sm:grid-cols-2', className)}>{children}</div>
}

// Courier API credentials — stored separately from the site settings doc.
function CourierPanel() {
  const { showToast } = useStore()
  const [defs, setDefs] = useState({})
  const [values, setValues] = useState({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(false)

  const load = () => {
    setLoading(true)
    setError(false)
    api.get('/admin/courier/config')
      .then((r) => {
        setDefs(r.data.definitions || {})
        setValues(r.data.config || {})
      })
      .catch(() => setError(true))
      .finally(() => setLoading(false))
  }
  useEffect(load, [])

  const setField = (provider, key, value) =>
    setValues((cur) => ({ ...cur, [provider]: { ...(cur[provider] || {}), [key]: value } }))

  const save = async () => {
    setSaving(true)
    try {
      await api.put('/admin/courier/config', { config: values })
      showToast('Courier settings saved')
      load()
    } catch (e) {
      showToast(errMsg(e, 'Could not save courier settings'), 'error')
    } finally {
      setSaving(false)
    }
  }

  if (error) return <SectionCard><ErrorState message="Could not load courier settings." onRetry={load} /></SectionCard>
  if (loading) return <Skeleton className="h-96 rounded-2xl" />

  return (
    <div className="space-y-4">
      <SectionCard
        title="Courier partners"
        description="Add each courier's merchant API credentials. Once configured, orders can be fraud-checked, booked and slip-printed from the order page in one click."
        actions={<Button size="sm" onClick={save} loading={saving}>Save courier settings</Button>}
      >
        <div className="space-y-5">
          {Object.entries(defs).map(([key, def]) => {
            const v = values[key] || {}
            return (
              <div key={key} className="rounded-xl border border-line p-4">
                <div className="mb-3 flex flex-wrap items-center gap-2">
                  <h3 className="text-sm font-semibold">{def.name}</h3>
                  {def.fraudCheck && <span className="rounded-full bg-primary-soft px-2 py-0.5 text-[10px] font-semibold text-primary-ink">Fraud check</span>}
                  {def.slip && <span className="rounded-full bg-subtle px-2 py-0.5 text-[10px] font-semibold text-ink-2">Slip</span>}
                  <span className="text-xs text-ink-3">{def.tagline}</span>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  {def.fields.map((f) => (
                    <Field key={f.key} label={f.label} optional={!f.secret}>
                      <Input
                        type={f.secret ? 'password' : 'text'}
                        value={v[f.key] || ''}
                        onChange={(e) => setField(key, f.key, e.target.value)}
                        placeholder={f.placeholder || (f.secret ? 'Leave blank to keep current' : '')}
                        autoComplete="off"
                      />
                    </Field>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      </SectionCard>
      <p className="px-1 text-xs text-ink-3">
        Get API credentials from each courier's merchant panel (Steadfast → API Integration, Pathao → Merchant API). Secrets are stored server-side only and never shown in full.
      </p>
    </div>
  )
}

function ToggleRow({ label, hint, checked, onChange }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4 py-1">
      <span>
        <span className="block text-sm font-medium">{label}</span>
        {hint && <span className="block text-xs text-ink-3">{hint}</span>}
      </span>
      <Switch checked={!!checked} onCheckedChange={onChange} />
    </label>
  )
}

export default function AdminSettings() {
  const { tab = 'general' } = useParams()
  const { setSite, showToast } = useStore()
  const [s, setS] = useState(null)
  const [saved, setSaved] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [saving, setSaving] = useState(false)

  const load = () => {
    setLoading(true)
    setError(false)
    api.get('/settings')
      .then((r) => { setS(r.data); setSaved(JSON.stringify(r.data)) })
      .catch(() => setError(true))
      .finally(() => setLoading(false))
  }
  useEffect(load, [])

  const dirty = useMemo(() => s && JSON.stringify(s) !== saved, [s, saved])
  useUnsavedGuard(dirty)

  const v = (path) => getIn(s, path) ?? ''
  const set = (path, value) => setS((cur) => setIn(cur, path, value))
  const bind = (path, type = 'text') => ({
    value: v(path),
    onChange: (e) => set(path, type === 'number' ? (e.target.value === '' ? '' : Number(e.target.value)) : e.target.value),
  })

  const save = async () => {
    setSaving(true)
    try {
      const { data } = await api.put('/settings', s)
      setS(data)
      setSaved(JSON.stringify(data))
      setSite({ ...DEFAULT_SITE, ...data })
      localStorage.setItem('cache.site', JSON.stringify(data))
      showToast('Settings saved. The store is updated.')
    } catch (e) {
      showToast(errMsg(e, 'Could not save settings'), 'error')
    } finally {
      setSaving(false)
    }
  }

  const savedSections = s?.home?.sections || []
  // Sections added after the settings were saved show up at the end, switched on
  const sections = [...savedSections, ...Object.keys(SECTION_LABELS).filter((id) => !savedSections.some((x) => x.id === id)).map((id) => ({ id, enabled: true }))]
  const moveSection = (i, d) => {
    const list = [...sections]
    const j = i + d
    if (j < 0 || j >= list.length) return
    ;[list[i], list[j]] = [list[j], list[i]]
    set('home.sections', list)
  }

  const pages = s?.pages || []
  const promises = s?.promises || []

  let body = null
  if (s) {
    if (tab === 'general') body = (
      <>
        <SectionCard title="Store" description="Your store name and logo appear in the header, footer and browser tab.">
          <div className="space-y-4">
            <Row>
              <Field label="Store name" htmlFor="s-name"><Input id="s-name" {...bind('siteName')} /></Field>
              <Field label="Tagline" htmlFor="s-tag" optional><Input id="s-tag" {...bind('tagline')} /></Field>
            </Row>
            <div className="grid gap-4 sm:grid-cols-[1fr_140px]">
              <ImageUploadField label="Logo" value={v('logoUrl')} onChange={(x) => set('logoUrl', x)} aspect="aspect-[3/1]" fit="contain" maxPx={800} hint="Wide logo, transparent PNG or SVG works best. Leave empty to use the default." />
              <ImageUploadField label="Favicon" value={v('faviconUrl')} onChange={(x) => set('faviconUrl', x)} aspect="aspect-square" fit="contain" maxPx={256} hint="Square, 512×512" />
            </div>
          </div>
        </SectionCard>
        <SectionCard title="Search engines" description="How your store appears in Google and when shared.">
          <div className="space-y-4">
            <Field label="Title" htmlFor="s-seot" hint={`${String(v('seo.title')).length}/60 characters`}><Input id="s-seot" {...bind('seo.title')} /></Field>
            <Field label="Description" htmlFor="s-seod" hint={`${String(v('seo.description')).length}/160 characters`}><Textarea id="s-seod" rows={3} {...bind('seo.description')} /></Field>
          </div>
        </SectionCard>
      </>
    )

    if (tab === 'announcement') body = (
      <SectionCard title="Announcement bar" description="A thin bar above the header for offers or notices.">
        <div className="space-y-4">
          <ToggleRow label="Show announcement bar" checked={v('announcement.enabled')} onChange={(x) => set('announcement.enabled', x)} />
          <Field label="Text" htmlFor="s-ann"><Input id="s-ann" {...bind('announcement.text')} placeholder="Free delivery on orders over ৳2,000" /></Field>
          <Field label="Link" htmlFor="s-annl" optional hint="Where the bar goes when tapped, e.g. /products?deals=true"><Input id="s-annl" {...bind('announcement.link')} /></Field>
          {v('announcement.enabled') && v('announcement.text') && (
            <div>
              <div className="mb-1.5 text-[13px] font-medium text-ink-2">Preview</div>
              <div className="rounded-lg bg-ink px-4 py-2 text-center text-[13px] text-white/85">{v('announcement.text')}</div>
            </div>
          )}
        </div>
      </SectionCard>
    )

    if (tab === 'contact') body = (
      <>
        <SectionCard title="Contact details" description="Shown in the footer and on order pages. Leave empty to hide.">
          <div className="space-y-4">
            <Row>
              <Field label="Phone" htmlFor="s-ph"><Input id="s-ph" type="tel" {...bind('contact.phone')} placeholder="09678-000000" /></Field>
              <Field label="WhatsApp number" htmlFor="s-wa" optional><Input id="s-wa" type="tel" {...bind('contact.whatsapp')} placeholder="01XXXXXXXXX" /></Field>
            </Row>
            <Row>
              <Field label="Email" htmlFor="s-em"><Input id="s-em" type="email" {...bind('contact.email')} /></Field>
              <Field label="Opening hours" htmlFor="s-hr" optional><Input id="s-hr" {...bind('contact.hours')} placeholder="Sat–Thu, 9am–9pm" /></Field>
            </Row>
            <Field label="Address" htmlFor="s-ad" optional><Textarea id="s-ad" rows={2} {...bind('contact.address')} /></Field>
          </div>
        </SectionCard>
        <SectionCard title="Social media" description="Full links to your pages. Empty ones are hidden.">
          <Row>
            {['facebook', 'instagram', 'youtube', 'tiktok'].map((k) => (
              <Field key={k} label={k[0].toUpperCase() + k.slice(1)} htmlFor={`s-${k}`}>
                <Input id={`s-${k}`} type="url" {...bind(`social.${k}`)} placeholder={`https://${k}.com/yourpage`} />
              </Field>
            ))}
          </Row>
        </SectionCard>
      </>
    )

    if (tab === 'delivery') body = (
      <>
        <SectionCard title="Delivery charges" description="Charged at checkout. Orders at or above the free delivery amount ship free.">
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label={`${v('delivery.insideLabel') || 'Inside'} (৳)`} htmlFor="s-din"><Input id="s-din" type="number" min="0" {...bind('delivery.inside', 'number')} /></Field>
              <Field label={`${v('delivery.outsideLabel') || 'Outside'} (৳)`} htmlFor="s-dout"><Input id="s-dout" type="number" min="0" {...bind('delivery.outside', 'number')} /></Field>
              <Field label="Free delivery from (৳)" htmlFor="s-dfree" hint="0 turns free delivery off"><Input id="s-dfree" type="number" min="0" {...bind('delivery.freeThreshold', 'number')} /></Field>
            </div>
            <Row>
              <Field label="Zone 1 name" htmlFor="s-dil"><Input id="s-dil" {...bind('delivery.insideLabel')} /></Field>
              <Field label="Zone 1 delivery time" htmlFor="s-die"><Input id="s-die" {...bind('delivery.insideEta')} placeholder="1–2 days" /></Field>
              <Field label="Zone 2 name" htmlFor="s-dol"><Input id="s-dol" {...bind('delivery.outsideLabel')} /></Field>
              <Field label="Zone 2 delivery time" htmlFor="s-doe"><Input id="s-doe" {...bind('delivery.outsideEta')} placeholder="3–5 days" /></Field>
            </Row>
          </div>
        </SectionCard>
        <SectionCard title="Payment methods" description="Which ways customers can pay at checkout.">
          <div className="divide-y divide-line">
            <div className="pb-3"><ToggleRow label="Cash on delivery" hint="Customer pays the courier" checked={v('payments.cod')} onChange={(x) => set('payments.cod', x)} /></div>
            <div className="py-3"><ToggleRow label="bKash" hint="Shown as an option; you confirm the payment manually" checked={v('payments.bkash')} onChange={(x) => set('payments.bkash', x)} /></div>
            <div className="pt-3"><ToggleRow label="Nagad" hint="Shown as an option; you confirm the payment manually" checked={v('payments.nagad')} onChange={(x) => set('payments.nagad', x)} /></div>
          </div>
          {!v('payments.cod') && !v('payments.bkash') && !v('payments.nagad') && (
            <p className="mt-3 rounded-lg bg-warning-soft px-3 py-2 text-[13px] text-warning">Turn on at least one payment method, or customers can not order.</p>
          )}
        </SectionCard>
      </>
    )

    if (tab === 'homepage') body = (
      <>
        <SectionCard title="Sections" description="Turn sections on or off and change their order.">
          <ul className="divide-y divide-line">
            {sections.map((sec, i) => (
              <li key={sec.id} className="flex items-center gap-3 py-2.5">
                <div className="flex flex-col">
                  <button type="button" onClick={() => moveSection(i, -1)} disabled={i === 0} className="grid size-6 place-items-center rounded text-ink-3 hover:bg-subtle hover:text-ink disabled:opacity-30" aria-label="Move up"><ArrowUp className="size-3.5" /></button>
                  <button type="button" onClick={() => moveSection(i, 1)} disabled={i === sections.length - 1} className="grid size-6 place-items-center rounded text-ink-3 hover:bg-subtle hover:text-ink disabled:opacity-30" aria-label="Move down"><ArrowDown className="size-3.5" /></button>
                </div>
                <div className={cn('min-w-0 flex-1', !sec.enabled && 'opacity-50')}>
                  <div className="text-sm font-medium">{SECTION_LABELS[sec.id]?.[0] || sec.id}</div>
                  <div className="text-xs text-ink-3">{SECTION_LABELS[sec.id]?.[1]}</div>
                </div>
                <Switch checked={sec.enabled} onCheckedChange={(x) => set('home.sections', sections.map((y, j) => (j === i ? { ...y, enabled: x } : y)))} aria-label={`Show ${SECTION_LABELS[sec.id]?.[0]}`} />
              </li>
            ))}
          </ul>
        </SectionCard>
        <SectionCard title="Headline" description="Shown at the top of the home page when there are no banners.">
          <div className="space-y-4">
            <Field label="Title" htmlFor="s-ht"><Input id="s-ht" {...bind('home.heroTitle')} /></Field>
            <Field label="Text" htmlFor="s-hx"><Textarea id="s-hx" rows={2} {...bind('home.heroText')} /></Field>
            <Field label="Button text" htmlFor="s-hc"><Input id="s-hc" {...bind('home.heroCta')} /></Field>
          </div>
        </SectionCard>
        <SectionCard
          title="Store promises"
          description="Short reasons to buy, shown in a row on the home page and product pages."
          actions={promises.length < 4 && <Button type="button" size="sm" variant="outline" onClick={() => set('promises', [...promises, { title: '', text: '' }])}><Plus /> Add</Button>}
        >
          <div className="space-y-3">
            {promises.map((p, i) => (
              <div key={i} className="flex items-start gap-2">
                <div className="grid flex-1 gap-2 sm:grid-cols-2">
                  <Input value={p.title} onChange={(e) => set('promises', promises.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)))} placeholder="Title, e.g. Cash on delivery" aria-label="Promise title" />
                  <Input value={p.text} onChange={(e) => set('promises', promises.map((x, j) => (j === i ? { ...x, text: e.target.value } : x)))} placeholder="Short line" aria-label="Promise text" />
                </div>
                <Button type="button" variant="ghost" size="icon" onClick={() => set('promises', promises.filter((_, j) => j !== i))} aria-label="Remove"><Trash2 /></Button>
              </div>
            ))}
            {!promises.length && <p className="text-sm text-ink-3">No promises. The section will be hidden.</p>}
          </div>
        </SectionCard>
      </>
    )

    if (tab === 'pages') body = (
      <>
        <SectionCard title="Footer" description="A short line about your store, shown under the logo in the footer.">
          <Textarea rows={3} {...bind('footer.about')} aria-label="Footer about text" />
        </SectionCard>
        <SectionCard
          title="Pages"
          description="Policy and information pages, linked from the footer. Separate paragraphs with an empty line."
          actions={<Button type="button" size="sm" variant="outline" onClick={() => set('pages', [...pages, { slug: '', title: '', body: '' }])}><Plus /> Add page</Button>}
        >
          <div className="space-y-4">
            {pages.map((p, i) => (
              <div key={i} className="rounded-xl border border-line p-4">
                <div className="grid gap-3 sm:grid-cols-[1fr_200px_auto]">
                  <Field label="Title" htmlFor={`pg-t-${i}`}>
                    <Input id={`pg-t-${i}`} value={p.title} onChange={(e) => set('pages', pages.map((x, j) => (j === i ? { ...x, title: e.target.value, slug: x.slug || e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') } : x)))} />
                  </Field>
                  <Field label="URL" htmlFor={`pg-s-${i}`} hint={`/page/${p.slug || '…'}`}>
                    <Input id={`pg-s-${i}`} value={p.slug} onChange={(e) => set('pages', pages.map((x, j) => (j === i ? { ...x, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-') } : x)))} />
                  </Field>
                  <div className="flex items-start gap-1 pt-[26px]">
                    {p.slug && <a href={`/page/${p.slug}`} target="_blank" rel="noreferrer" className="grid size-11 place-items-center rounded-xl text-ink-3 hover:bg-subtle hover:text-ink" aria-label="Open page"><ExternalLink className="size-4" /></a>}
                    <Button type="button" variant="ghost" size="icon" className="size-11 hover:text-danger" onClick={() => set('pages', pages.filter((_, j) => j !== i))} aria-label="Remove page"><Trash2 /></Button>
                  </div>
                </div>
                <Field label="Content" htmlFor={`pg-b-${i}`} className="mt-3">
                  <Textarea id={`pg-b-${i}`} rows={8} value={p.body} onChange={(e) => set('pages', pages.map((x, j) => (j === i ? { ...x, body: e.target.value } : x)))} />
                </Field>
              </div>
            ))}
            {!pages.length && <p className="text-sm text-ink-3">No pages yet.</p>}
          </div>
        </SectionCard>
      </>
    )

    if (tab === 'courier') body = <CourierPanel />

    if (tab === 'tracking') body = (
      <SectionCard title="Meta (Facebook) Pixel" description="Measures visits, add-to-cart and purchases for your Facebook ads. Loaded only after the page has finished loading.">
        <Field label="Pixel ID" htmlFor="s-px" hint="Numbers only, from Meta Events Manager. Leave empty to turn tracking off.">
          <Input id="s-px" inputMode="numeric" {...bind('metaPixelId')} placeholder="123456789012345" />
        </Field>
      </SectionCard>
    )
  }

  return (
    <div className="pb-20">
      <div className="mb-5">
        <h1 className="text-xl font-semibold tracking-tight">Site settings</h1>
        <p className="mt-0.5 text-sm text-ink-3">Everything customers see on your storefront.</p>
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-[200px_1fr]">
        <nav className="no-scrollbar -mx-3 flex gap-1 overflow-x-auto px-3 lg:sticky lg:top-20 lg:mx-0 lg:flex-col lg:px-0" aria-label="Settings sections">
          {TABS.map(([k, l]) => (
            <NavLink
              key={k}
              to={`/admin/settings/${k}`}
              className={() => cn(
                'flex h-9 shrink-0 items-center rounded-lg px-3 text-sm transition-colors',
                tab === k ? 'bg-surface font-medium text-ink shadow-card ring-1 ring-line' : 'text-ink-2 hover:bg-subtle hover:text-ink'
              )}
            >
              {l}
            </NavLink>
          ))}
        </nav>

        <div className="min-w-0 space-y-4">
          {error ? (
            <SectionCard><ErrorState message="Could not load settings." onRetry={load} /></SectionCard>
          ) : loading ? (
            <>
              <Skeleton className="h-64 rounded-2xl" />
              <Skeleton className="h-40 rounded-2xl" />
            </>
          ) : body}
        </div>
      </div>

      {s && (
        <div className={cn('fixed inset-x-0 bottom-0 z-20 border-t border-line bg-surface/95 backdrop-blur transition-transform lg:left-[248px]', dirty ? 'translate-y-0' : 'translate-y-full')}>
          <div className="mx-auto flex max-w-[1400px] items-center justify-end gap-2 px-3 py-3 sm:px-6">
            <span className="mr-auto text-[13px] text-ink-3">Unsaved changes</span>
            <Button variant="ghost" onClick={() => setS(JSON.parse(saved))} disabled={saving}>Discard</Button>
            <Button onClick={save} loading={saving}>Save changes</Button>
          </div>
        </div>
      )}
    </div>
  )
}
