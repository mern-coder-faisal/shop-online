import { useStore } from '../context/StoreContext'
import { ProductGrid } from '../components/ProductCard'
import { useLang } from '../i18n'

export default function Wishlist() {
  const { wishlist } = useStore()
  const { t } = useLang()
  return (
    <div className="max-w-7xl mx-auto px-4 py-6 pb-24 lg:pb-6">
      <h1 className="text-2xl font-extrabold text-gray-900 mb-6">{t('wishlist.titleCount', { count: wishlist.length })}</h1>
      <ProductGrid products={wishlist} loading={false} />
    </div>
  )
}
