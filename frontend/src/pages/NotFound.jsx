import { Link } from 'react-router-dom'
import SearchBox from '../components/SearchBox'
import { useStore } from '../context/StoreContext'
import { useTitle } from '../components/store/shared'

export default function NotFound() {
  const { categories } = useStore()
  useTitle('Page not found')
  return (
    <div className="container-x flex flex-col items-center py-20 text-center sm:py-28">
      <p className="text-sm font-medium text-ink-3 tabular-nums">404</p>
      <h1 className="mt-2 text-3xl font-semibold sm:text-4xl">We can't find that page</h1>
      <p className="mt-3 max-w-md text-[15px] text-ink-2">The link may be old or mistyped. Try searching, or pick a category below.</p>
      <div className="mt-8 w-full max-w-md">
        <SearchBox size="lg" />
      </div>
      <div className="mt-8 flex max-w-2xl flex-wrap justify-center gap-2">
        <Link to="/" className="inline-flex h-10 items-center rounded-xl bg-ink px-4 text-sm font-medium text-white">Go to home</Link>
        {categories.slice(0, 6).map((c) => (
          <Link key={c._id} to={`/category/${c.slug}`} className="inline-flex h-10 items-center rounded-xl border border-line bg-surface px-4 text-sm text-ink-2 hover:border-line-strong hover:text-ink">{c.name}</Link>
        ))}
      </div>
    </div>
  )
}
