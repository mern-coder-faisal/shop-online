import { useParams } from 'react-router-dom'
import { useStore } from '../context/StoreContext'
import { PageHeader, useTitle } from '../components/store/shared'
import NotFound from './NotFound'

export default function InfoPage() {
  const { slug } = useParams()
  const { site } = useStore()
  const page = (site.pages || []).find((p) => p.slug === slug)
  useTitle(page?.title)
  if (!page) return <NotFound />
  const paragraphs = String(page.body || '').split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean)
  return (
    <div className="container-x max-w-3xl pb-8">
      <PageHeader title={page.title} crumbs={[{ label: 'Home', to: '/' }, { label: page.title }]} />
      <article className="space-y-5 rounded-2xl border border-line bg-surface p-6 text-[15px] leading-relaxed text-ink-2 sm:p-10">
        {paragraphs.map((p, i) =>
          /^#{1,3}\s/.test(p) ? (
            <h2 key={i} className="pt-2 text-lg font-semibold text-ink">{p.replace(/^#{1,3}\s/, '')}</h2>
          ) : (
            <p key={i} className="whitespace-pre-line">{p}</p>
          )
        )}
      </article>
    </div>
  )
}
