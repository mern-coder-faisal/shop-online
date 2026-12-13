import { Link } from 'react-router-dom'
import { Heart } from 'lucide-react'
import { useStore } from '../context/StoreContext'
import ProductCard, { gridCls } from '../components/ProductCard'
import { EmptyState } from '../components/ui/display'
import { PageHeader, useTitle } from '../components/store/shared'

export default function Wishlist() {
  const { wishlist } = useStore()
  useTitle('Wishlist')
  return (
    <div className="container-x pb-8">
      <PageHeader title="Wishlist" subtitle={wishlist.length ? `${wishlist.length} saved ${wishlist.length === 1 ? 'item' : 'items'}` : undefined} />
      {wishlist.length ? (
        <div className={gridCls}>{wishlist.map((p) => <ProductCard key={p._id} product={p} />)}</div>
      ) : (
        <EmptyState
          icon={Heart}
          title="Nothing saved yet"
          text="Tap the heart on any product to keep it here for later."
          action={<Link to="/products" className="inline-flex h-11 items-center rounded-xl bg-ink px-5 text-sm font-medium text-white">Browse products</Link>}
        />
      )}
    </div>
  )
}
