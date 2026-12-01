import {
  Smartphone, Laptop, Home, Shirt, Sparkles, ShoppingBasket, Dumbbell,
  BookOpen, Car, Watch, Gem, Package, Gamepad2, Baby,
} from 'lucide-react'

const ICONS = {
  'electronics': Smartphone,
  'mobile-accessories': Smartphone,
  'computer-it': Laptop,
  'home-kitchen': Home,
  'fashion-men': Shirt,
  'fashion-women': Sparkles,
  'beauty-personal-care': Sparkles,
  'groceries-food': ShoppingBasket,
  'sports-fitness': Dumbbell,
  'toys-baby': Gamepad2,
  'books-stationery': BookOpen,
  'automobile': Car,
  'watches': Watch,
  'jewelry': Gem,
}

export function CategoryIcon({ slug, name, className = 'h-5 w-5' }) {
  const Icon = ICONS[slug] || Package
  return <Icon className={className} />
}
