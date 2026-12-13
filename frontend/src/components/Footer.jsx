import { Link } from 'react-router-dom'
import { Phone, Mail, MapPin, Clock, Truck, ArrowRight, ArrowUp, Banknote, ShieldCheck, RotateCcw } from 'lucide-react'
import { useStore } from '../context/StoreContext'
import Logo from './Logo'
import { SocialIcon, SOCIAL_LABELS } from './SocialIcons'

function Col({ title, children }) {
  return (
    <div>
      <h2 className="mb-5 text-[13px] font-semibold uppercase tracking-[0.12em] text-white/50">{title}</h2>
      <ul className="space-y-3 text-[15px] text-white/75">{children}</ul>
    </div>
  )
}

const FLink = ({ to, children }) => (
  <li>
    <Link to={to} className="group inline-flex items-center gap-1.5 transition-colors hover:text-white">
      {children}
      <ArrowRight className="size-3.5 -translate-x-1 opacity-0 transition-[opacity,transform] group-hover:translate-x-0 group-hover:opacity-100" />
    </Link>
  </li>
)

function ContactRow({ icon: Icon, label, children, href }) {
  const body = (
    <>
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white/[0.06] text-primary ring-1 ring-white/10">
        <Icon className="size-[18px]" />
      </span>
      <span className="min-w-0">
        <span className="block text-xs text-white/50">{label}</span>
        <span className="block text-[15px] text-white/85">{children}</span>
      </span>
    </>
  )
  return (
    <li>
      {href ? (
        <a href={href} className="flex items-center gap-3 transition-colors hover:text-white">{body}</a>
      ) : (
        <div className="flex items-center gap-3">{body}</div>
      )}
    </li>
  )
}

const TRUST = [
  [Banknote, 'Cash on delivery'],
  [RotateCcw, 'Easy returns'],
  [ShieldCheck, 'Genuine products'],
]

export default function Footer() {
  const { categories, site } = useStore()
  const c = site.contact || {}
  const social = Object.entries(site.social || {}).filter(([, url]) => url)
  if (c.whatsapp) social.push(['whatsapp', `https://wa.me/${String(c.whatsapp).replace(/\D/g, '').replace(/^0/, '880')}`])
  const year = new Date().getFullYear()
  const pay = [['cod', 'Cash on delivery'], ['bkash', 'bKash'], ['nagad', 'Nagad']].filter(([k]) => (site.payments || { cod: true })[k])
  const tel = c.phone && `tel:${c.phone.replace(/[^\d+]/g, '')}`
  const hasContact = c.phone || c.email || c.address || c.hours

  return (
    <footer className="mt-12 bg-[#0B0D1D] pb-20 text-white lg:pb-0">
      {/* Help band */}
      <div className="container-x pt-10 sm:pt-12">
        <div className="flex flex-col gap-6 rounded-3xl bg-primary-ink p-6 sm:p-8 lg:flex-row lg:items-center lg:justify-between lg:px-10">
          <div className="flex items-center gap-4">
            <span className="hidden size-14 shrink-0 place-items-center rounded-2xl bg-white/15 sm:grid">
              <Truck className="size-7" />
            </span>
            <div>
              <h2 className="text-xl font-semibold tracking-tight text-white sm:text-2xl">Where's my order?</h2>
              <p className="mt-1 text-sm text-white/85 sm:text-[15px]">Track it any time with your order ID and phone number.</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Link to="/track-order" className="inline-flex h-12 items-center gap-2 rounded-full bg-white px-6 text-[15px] font-semibold text-ink transition-colors hover:bg-white/90">
              Track order <ArrowRight className="size-4" />
            </Link>
            {tel && (
              <a href={tel} className="inline-flex h-12 items-center gap-2 rounded-full px-5 text-[15px] font-semibold text-white ring-1 ring-white/40 transition-colors hover:bg-white/10">
                <Phone className="size-4" /> Call us
              </a>
            )}
          </div>
        </div>
      </div>

      <div className="container-x grid grid-cols-2 gap-x-6 gap-y-12 py-14 lg:grid-cols-12 lg:gap-8">
        <div className="col-span-2 lg:col-span-4">
          <Logo className="rounded-2xl bg-white px-3.5 py-2.5" />
          {site.footer?.about && <p className="mt-5 max-w-sm text-[15px] leading-relaxed text-white/65">{site.footer.about}</p>}
          <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-2.5 text-sm text-white/80">
            {TRUST.map(([Icon, label]) => (
              <li key={label} className="inline-flex items-center gap-2">
                <Icon className="size-4 text-primary" /> {label}
              </li>
            ))}
          </ul>
          {social.length > 0 && (
            <div className="mt-7 flex gap-2">
              {social.map(([name, url]) => (
                <a
                  key={name}
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={SOCIAL_LABELS[name]}
                  className="grid size-10 place-items-center rounded-full bg-white/[0.06] text-white/80 ring-1 ring-white/10 transition-colors hover:bg-primary-ink hover:text-white hover:ring-primary-ink"
                >
                  <SocialIcon name={name} />
                </a>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-2">
          <Col title="Shop">
            <FLink to="/products?deals=true">Hot deals</FLink>
            <FLink to="/products?isNew=true">New arrivals</FLink>
            <FLink to="/products?sort=popular">Best sellers</FLink>
            {categories.slice(0, 3).map((cat) => (
              <FLink key={cat._id} to={`/category/${cat.slug}`}>{cat.name}</FLink>
            ))}
          </Col>
        </div>

        <div className="lg:col-span-2">
          <Col title="Help">
            <FLink to="/track-order">Track your order</FLink>
            <FLink to="/orders">My orders</FLink>
            <FLink to="/account">My account</FLink>
            <FLink to="/wishlist">Wishlist</FLink>
            {(site.pages || []).filter((p) => p.slug === 'returns').map((p) => (
              <FLink key={p.slug} to={`/page/${p.slug}`}>{p.title}</FLink>
            ))}
          </Col>
        </div>

        <div className="col-span-2 lg:col-span-4">
          {hasContact && (
            <Col title="Get in touch">
              {c.phone && <ContactRow icon={Phone} label="Hotline" href={tel}>{c.phone}</ContactRow>}
              {c.email && <ContactRow icon={Mail} label="Email" href={`mailto:${c.email}`}>{c.email}</ContactRow>}
              {c.address && <ContactRow icon={MapPin} label="Address">{c.address}</ContactRow>}
              {c.hours && <ContactRow icon={Clock} label="Open">{c.hours}</ContactRow>}
            </Col>
          )}
          {pay.length > 0 && (
            <div className={hasContact ? 'mt-8' : ''}>
              <h2 className="mb-4 text-[13px] font-semibold uppercase tracking-[0.12em] text-white/50">We accept</h2>
              <div className="flex flex-wrap gap-2">
                {pay.map(([k, label]) => (
                  <span key={k} className="inline-flex h-9 items-center gap-2 rounded-lg bg-white/[0.06] px-3 text-[13px] font-medium text-white/85 ring-1 ring-white/10">
                    {k === 'cod' && <Banknote className="size-4 text-primary" />}
                    {label}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="container-x flex flex-col gap-4 py-6 text-[13px] text-white/55 sm:flex-row sm:items-center sm:justify-between">
          <span>© {year} {site.siteName}. All rights reserved.</span>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            <nav className="flex flex-wrap gap-x-6 gap-y-2" aria-label="Legal">
              {(site.pages || []).filter((p) => p.slug !== 'returns').map((p) => (
                <Link key={p.slug} to={`/page/${p.slug}`} className="transition-colors hover:text-white">{p.title}</Link>
              ))}
            </nav>
            <button
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-white/75 ring-1 ring-white/15 transition-colors hover:bg-white/10 hover:text-white"
            >
              <ArrowUp className="size-3.5" /> Back to top
            </button>
          </div>
        </div>
      </div>
    </footer>
  )
}
