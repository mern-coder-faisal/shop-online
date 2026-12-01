import { Link } from 'react-router-dom'
import { Globe, MessageCircle, Share2, Rss, Phone, Mail, MapPin, CreditCard } from 'lucide-react'
import { useStore } from '../context/StoreContext'
import { CategoryIcon } from '../lib/categoryIcons'

export default function Footer() {
  const { categories } = useStore()
  return (
    <footer className="bg-black text-gray-300 mt-4">
      <div className="max-w-7xl mx-auto px-4 py-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
        <div>
          <div className="text-2xl font-extrabold text-white mb-3 flex items-center gap-2">
            <div className="w-9 h-9 rounded-lg bg-white flex items-center justify-center text-gray-900 font-extrabold">S</div>
            Shop<span className="text-white">BD</span>
          </div>
          <p className="text-sm text-gray-400 leading-relaxed">
            বাংলাদেশের বিশ্বস্ত অনলাইন শপ। সব ধরনের পণ্য সেরা দামে, হোম ডেলিভারি সুবিধাসহ।
          </p>
          <div className="mt-4 flex gap-2">
            {[Globe, MessageCircle, Share2, Rss].map((Icon, i) => (
              <a key={i} className="w-9 h-9 rounded-lg bg-white/10 flex items-center justify-center hover:bg-white/20 transition-colors cursor-pointer">
                <Icon className="h-4 w-4" />
              </a>
            ))}
          </div>
        </div>
        <div>
          <h4 className="text-white font-semibold mb-3">Categories</h4>
          <ul className="space-y-2 text-sm">
            {categories.slice(0, 6).map((c) => (
              <li key={c._id}>
                <Link to={`/category/${c.slug}`} className="hover:text-white transition-colors flex items-center gap-2">
                  {c.image ? (
                    <img src={c.image} alt="" className="w-5 h-5 rounded object-cover" />
                  ) : (
                    <CategoryIcon slug={c.slug} className="h-3.5 w-3.5 text-gray-400" />
                  )}
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h4 className="text-white font-semibold mb-3">Customer Service</h4>
          <ul className="space-y-2 text-sm">
            <li><Link to="/track-order" className="hover:text-white transition-colors">Track Your Order</Link></li>
            <li><Link to="/cart" className="hover:text-white transition-colors">Shopping Cart</Link></li>
            <li><Link to="/wishlist" className="hover:text-white transition-colors">Wishlist</Link></li>
            <li><Link to="/login" className="hover:text-white transition-colors">My Account</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="text-white font-semibold mb-3">Contact Us</h4>
          <ul className="space-y-2.5 text-sm text-gray-400">
            <li className="flex items-center gap-2"><Phone className="h-4 w-4 text-white" /> 09678-000000</li>
            <li className="flex items-center gap-2"><Mail className="h-4 w-4 text-white" /> support@shopbd.com</li>
            <li className="flex items-center gap-2"><MapPin className="h-4 w-4 text-white" /> Dhaka, Bangladesh</li>
            <li className="flex items-center gap-2 pt-2"><CreditCard className="h-4 w-4 text-white" /> Cash on Delivery, bKash, Nagad</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10 py-4 text-center text-xs text-gray-500">
        © {new Date().getFullYear()} ShopBD. All rights reserved.
      </div>
    </footer>
  )
}
