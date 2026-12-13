import { Link } from 'react-router-dom'
import { Phone, Mail, MapPin, Clock, Banknote, RotateCcw, ShieldCheck, Truck } from 'lucide-react'
import { useStore } from '../context/StoreContext'
import Logo from './Logo'
import { SocialIcon, SOCIAL_LABELS } from './SocialIcons'

function Col({ title, children }) {
  return (
    <div>
      <h2 className="mb-4 text-sm font-semibold uppercase tracking-wider text-white">{title}</h2>
      <ul className="space-y-2.5 text-sm text-white/65">{children}</ul>
    </div>
  )
}

const FLink = ({ to, children }) => (
  <li>
    <Link to={to} className="transition-colors hover:text-white">{children}</Link>
  </li>
)

export default function Footer() {
  const { categories, site } = useStore()
  const c = site.contact || {}
  const social = Object.entries(site.social || {}).filter(([, url]) => url)
  if (c.whatsapp) social.push(['whatsapp', `https://wa.me/${String(c.whatsapp).replace(/\D/g, '').replace(/^0/, '880')}`])
  const year = new Date().getFullYear()

  return (
    <footer className="mt-10 bg-ink pb-20 text-white lg:pb-0">
      <div className="border-b border-white/10">
        <div className="container-x grid grid-cols-2 gap-5 py-7 lg:grid-cols-4">
          {(site.promises || []).slice(0, 4).map((p, n) => {
            const Icon = [Banknote, RotateCcw, ShieldCheck, Truck][n % 4]
            return (
              <div key={n} className="flex items-center gap-3">
                <span className="grid size-11 shrink-0 place-items-center rounded-full bg-white/10 text-primary"><Icon className="size-5" /></span>
                <div className="min-w-0">
                  <div className="text-sm font-semibold">{p.title}</div>
                  <div className="truncate text-xs text-white/55">{p.text}</div>
                </div>
              </div>
            )
          })}
        </div>
      </div>
      <div className="container-x grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-12 lg:py-14">
        <div className="sm:col-span-2 lg:col-span-4">
          <span className="inline-flex rounded-xl bg-white px-3 py-2"><Logo /></span>
          {site.footer?.about && <p className="mt-4 max-w-sm text-sm leading-relaxed text-white/65">{site.footer.about}</p>}
          <div className="mt-5">
            <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-white/50">We accept</div>
            <div className="flex flex-wrap gap-2">
              {[['cod', 'Cash on delivery'], ['bkash', 'bKash'], ['nagad', 'Nagad']]
                .filter(([k]) => (site.payments || { cod: true })[k])
                .map(([k, label]) => (
                  <span key={k} className="rounded-md bg-white px-2.5 py-1 text-xs font-semibold text-ink">{label}</span>
                ))}
            </div>
          </div>
          {social.length > 0 && (
            <div className="mt-5 flex gap-2">
              {social.map(([name, url]) => (
                <a
                  key={name}
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={SOCIAL_LABELS[name]}
                  className="grid size-10 place-items-center rounded-full bg-white/10 text-white/80 transition-colors hover:bg-primary-ink hover:text-white"
                >
                  <SocialIcon name={name} />
                </a>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-2">
          <Col title="Shop">
            <FLink to="/products">All products</FLink>
            <FLink to="/products?deals=true">Deals</FLink>
            <FLink to="/products?isNew=true">New arrivals</FLink>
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
            {(site.pages || []).filter((p) => p.slug === 'returns').map((p) => (
              <FLink key={p.slug} to={`/page/${p.slug}`}>{p.title}</FLink>
            ))}
          </Col>
        </div>

        <div className="lg:col-span-4">
          <Col title="Contact">
            {c.phone && (
              <li><a href={`tel:${c.phone.replace(/[^\d+]/g, '')}`} className="inline-flex items-center gap-2.5 hover:text-white"><Phone className="size-4 text-primary" /> {c.phone}</a></li>
            )}
            {c.email && (
              <li><a href={`mailto:${c.email}`} className="inline-flex items-center gap-2.5 hover:text-white"><Mail className="size-4 text-primary" /> {c.email}</a></li>
            )}
            {c.address && <li className="flex items-start gap-2.5"><MapPin className="mt-0.5 size-4 shrink-0 text-primary" /> {c.address}</li>}
            {c.hours && <li className="flex items-center gap-2.5"><Clock className="size-4 text-primary" /> {c.hours}</li>}
            {!c.phone && !c.email && !c.address && (
              <li><Link to="/track-order" className="hover:text-white">Questions about an order? Track it here.</Link></li>
            )}
          </Col>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="container-x flex flex-col gap-3 py-6 text-[13px] text-white/55 sm:flex-row sm:items-center sm:justify-between">
          <span>© {year} {site.siteName}. All rights reserved.</span>
          <nav className="flex flex-wrap gap-x-5 gap-y-2" aria-label="Legal">
            {(site.pages || []).filter((p) => p.slug !== 'returns').map((p) => (
              <Link key={p.slug} to={`/page/${p.slug}`} className="hover:text-white">{p.title}</Link>
            ))}
          </nav>
        </div>
      </div>
    </footer>
  )
}
