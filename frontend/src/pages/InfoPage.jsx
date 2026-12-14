import { useParams } from 'react-router-dom'
import { useStore } from '../context/StoreContext'
import { PageHeader, useTitle } from '../components/store/shared'
import NotFound from './NotFound'

// Render a paragraph block: ## headings, "- " bullets -> ul, "1." -> ol, else text
function Rich({ text }) {
  const lines = String(text).split('\n').map((l) => l.trim()).filter(Boolean)
  const blocks = []
  let list = null
  for (const line of lines) {
    const bullet = line.match(/^[-•]\s+(.*)/)
    const num = line.match(/^\d+[.)]\s+(.*)/)
    if (bullet || num) {
      const type = bullet ? 'ul' : 'ol'
      if (list?.type !== type) { list = { type, items: [] }; blocks.push(list) }
      list.items.push((bullet || num)[1])
    } else {
      list = null
      blocks.push({ type: 'p', text: line })
    }
  }
  return (
    <div className="space-y-2.5">
      {blocks.map((b, j) =>
        b.type === 'ul' ? (
          <ul key={j} className="list-disc space-y-1.5 pl-5 marker:text-primary-ink">{b.items.map((t, k) => <li key={k}>{t}</li>)}</ul>
        ) : b.type === 'ol' ? (
          <ol key={j} className="list-decimal space-y-1.5 pl-5 marker:font-semibold marker:text-ink">{b.items.map((t, k) => <li key={k}>{t}</li>)}</ol>
        ) : (
          <p key={j}>{b.text}</p>
        )
      )}
    </div>
  )
}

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
      <article className="space-y-6 rounded-[22px] border border-[#E9EDF2] bg-surface p-6 text-[15px] leading-relaxed text-ink-2 shadow-card sm:p-10">
        {paragraphs.map((p, i) =>
          /^#{1,3}\s/.test(p) ? (
            <h2 key={i} className="pt-2 text-lg font-semibold text-ink">{p.replace(/^#{1,3}\s/, '')}</h2>
          ) : (
            <Rich key={i} text={p} />
          )
        )}
      </article>
    </div>
  )
}
