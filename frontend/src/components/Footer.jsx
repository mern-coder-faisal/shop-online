import { Link } from 'react-router-dom'
import { Phone, Mail, MapPin, Clock } from 'lucide-react'
import { useStore } from '../context/StoreContext'
import Logo from './Logo'
import { SocialIcon, SOCIAL_LABELS } from './SocialIcons'

function Col({ title, children }) {
  return (
    <div>
      <h2 className="mb-4 text-sm font-semibold">{title}</h2>
      <ul className="space-y-2.5 text-sm text-ink-2">{children}</ul>
    </div>
  )
}

const FLink = ({ to, children }) => (
  <li>
    <Link to={to} className="transition-colors hover:text-ink">{children}</Link>
  </li>
)

export default function Footer() {
  const { categories, site } = useStore()
  const c = site.contact || {}
  const social = Object.entries(site.social || {}).filter(([, url]) => url)
  if (c.whatsapp) social.push(['whatsapp', `https://wa.me/${String(c.whatsapp).replace(/\D/g, '').replace(/^0/, '880')}`])
  const year = new Date().getFullYear()

  return (
    <footer className="mt-16 border-t border-line bg-surface pb-20 lg:pb-0">
      <div className="container-x grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-12 lg:py-16">
        <div className="sm:col-span-2 lg:col-span-4">
          <Logo />
          {site.footer?.about && <p className="mt-4 max-w-sm text-sm leading-relaxed text-ink-2">{site.footer.about}</p>}
          {social.length > 0 && (
            <div className="mt-5 flex gap-2">
              {social.map(([name, url]) => (
                <a
                  key={name}
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={SOCIAL_LABELS[name]}
                  className="grid size-10 place-items-center rounded-xl border border-line text-ink-2 transition-colors hover:border-line-strong hover:text-ink"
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
              <li><a href={`tel:${c.phone.replace(/[^\d+]/g, '')}`} className="inline-flex items-center gap-2.5 hover:text-ink"><Phone className="size-4 text-ink-3" /> {c.phone}</a></li>
            )}
            {c.email && (
              <li><a href={`mailto:${c.email}`} className="inline-flex items-center gap-2.5 hover:text-ink"><Mail className="size-4 text-ink-3" /> {c.email}</a></li>
            )}
            {c.address && <li className="flex items-start gap-2.5"><MapPin className="mt-0.5 size-4 shrink-0 text-ink-3" /> {c.address}</li>}
            {c.hours && <li className="flex items-center gap-2.5"><Clock className="size-4 text-ink-3" /> {c.hours}</li>}
            {!c.phone && !c.email && !c.address && (
              <li><Link to="/track-order" className="hover:text-ink">Questions about an order? Track it here.</Link></li>
            )}
          </Col>
        </div>
      </div>

      <div className="border-t border-line">
        <div className="container-x flex flex-col gap-3 py-6 text-[13px] text-ink-3 sm:flex-row sm:items-center sm:justify-between">
          <span>© {year} {site.siteName}. All rights reserved.</span>
          <nav className="flex flex-wrap gap-x-5 gap-y-2" aria-label="Legal">
            {(site.pages || []).filter((p) => p.slug !== 'returns').map((p) => (
              <Link key={p.slug} to={`/page/${p.slug}`} className="hover:text-ink">{p.title}</Link>
            ))}
          </nav>
        </div>
      </div>
    </footer>
  )
}
