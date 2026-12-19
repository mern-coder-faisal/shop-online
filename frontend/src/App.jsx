import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom'
import { lazy, Suspense, useEffect } from 'react'
import TopProgress from './components/TopProgress'
import { setLoading } from './api'
import { Skeleton } from './components/ui/display'
import { ProductCardSkeleton, gridCls } from './components/ProductCard'
import { StoreProvider } from './context/StoreContext'
import Header from './components/Header'
import Footer from './components/Footer'
import Home from './pages/Home'
import CartDrawer from './components/CartDrawer'
import Toasts from './components/Toasts'
import MobileNav from './components/MobileNav'
import MetaPixel from './components/MetaPixel'
import WelcomePopup from './components/WelcomePopup'
import ChatWidget from './components/ChatWidget'

// Everything except the home page loads on demand
const Products = lazy(() => import('./pages/Products'))
const ProductDetail = lazy(() => import('./pages/ProductDetail'))
const Cart = lazy(() => import('./pages/Cart'))
const Checkout = lazy(() => import('./pages/Checkout'))
const OrderSuccess = lazy(() => import('./pages/OrderSuccess'))
const Login = lazy(() => import('./pages/Login'))
const ForgotPassword = lazy(() => import('./pages/ForgotPassword'))
const Register = lazy(() => import('./pages/Register'))
const Orders = lazy(() => import('./pages/Orders'))
const Account = lazy(() => import('./pages/Account'))
const TrackOrder = lazy(() => import('./pages/TrackOrder'))
const Wishlist = lazy(() => import('./pages/Wishlist'))
const InfoPage = lazy(() => import('./pages/InfoPage'))
const NotFound = lazy(() => import('./pages/NotFound'))

const Admin = lazy(() => import('./pages/admin/Admin'))
const Dashboard = lazy(() => import('./pages/admin/Dashboard'))
const AdminProducts = lazy(() => import('./pages/admin/AdminProducts'))
const ProductForm = lazy(() => import('./pages/admin/ProductForm'))
const AdminCategories = lazy(() => import('./pages/admin/AdminCategories'))
const AdminAttributes = lazy(() => import('./pages/admin/AdminAttributes'))
const AdminOrders = lazy(() => import('./pages/admin/AdminOrders'))
const AdminUsers = lazy(() => import('./pages/admin/AdminUsers'))
const AdminBanners = lazy(() => import('./pages/admin/AdminBanners'))
const AdminLeads = lazy(() => import('./pages/admin/AdminLeads'))
const AdminSettings = lazy(() => import('./pages/admin/AdminSettings'))
const AdminMessageWeb = lazy(() => import('./pages/admin/AdminMessageWeb'))
const AdminLandingPages = lazy(() => import('./pages/admin/AdminLandingPages'))
const LandingPage = lazy(() => import('./pages/LandingPage'))

export default function App() {
  return (
      <StoreProvider>
        <BrowserRouter>
          <Routes>
            <Route
              path="/admin"
              element={
                <Suspense fallback={<FullPageLoader />}>
                  <Admin />
                </Suspense>
              }
            >
              <Route index element={<Dashboard />} />
              <Route path="products" element={<AdminProducts />} />
              <Route path="products/new" element={<ProductForm />} />
              <Route path="products/:id/edit" element={<ProductForm />} />
              <Route path="categories" element={<AdminCategories />} />
              <Route path="attributes" element={<AdminAttributes />} />
              <Route path="orders" element={<AdminOrders />} />
              <Route path="users" element={<AdminUsers />} />
              <Route path="banners" element={<AdminBanners />} />
              <Route path="leads" element={<AdminLeads />} />
              <Route path="message-web" element={<AdminMessageWeb />} />
              <Route path="landing-pages" element={<AdminLandingPages />} />
              <Route path="settings" element={<AdminSettings />} />
              <Route path="settings/:tab" element={<AdminSettings />} />
            </Route>
            <Route path="/lp/:slug" element={<LandingPage />} />
            <Route path="*" element={<StoreLayout />} />
          </Routes>
        </BrowserRouter>
      </StoreProvider>
  )
}

function FullPageLoader() {
  return (
    <div className="grid min-h-dvh place-items-center bg-canvas">
      <div className="size-6 animate-spin rounded-full border-2 border-line border-t-ink" />
    </div>
  )
}

// Route-shaped skeleton while a page's code downloads; also drives the top bar
function PageLoader() {
  const { pathname } = useLocation()
  useEffect(() => {
    setLoading(1)
    return () => setLoading(-1)
  }, [])
  if (pathname.startsWith('/product/')) return <ProductSkeleton />
  if (pathname.startsWith('/products') || pathname.startsWith('/category')) return <GridSkeleton />
  return (
    <div className="container-x max-w-3xl py-10">
      <Skeleton className="h-4 w-40" />
      <Skeleton className="mt-4 h-9 w-2/3" />
      <div className="mt-8 space-y-3 rounded-2xl border border-line bg-surface p-6">
        {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-12 rounded-xl" />)}
      </div>
    </div>
  )
}

function GridSkeleton() {
  return (
    <div className="container-x py-6">
      <Skeleton className="h-4 w-32" />
      <Skeleton className="mt-4 h-9 w-56" />
      <div className="mt-8 grid gap-6 lg:grid-cols-[240px_1fr]">
        <div className="hidden space-y-3 lg:block">{Array.from({ length: 10 }).map((_, i) => <Skeleton key={i} className="h-8" />)}</div>
        <div className={gridCls}>{Array.from({ length: 10 }).map((_, i) => <ProductCardSkeleton key={i} />)}</div>
      </div>
    </div>
  )
}

function ProductSkeleton() {
  return (
    <div className="container-x py-6">
      <Skeleton className="h-4 w-64" />
      <div className="mt-6 grid gap-8 lg:grid-cols-2 lg:gap-12">
        <div>
          <Skeleton className="aspect-square rounded-2xl" />
          <div className="mt-3 flex gap-2">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="size-16 rounded-xl" />)}</div>
        </div>
        <div>
          <Skeleton className="h-4 w-24" />
          <Skeleton className="mt-3 h-8 w-11/12" />
          <Skeleton className="mt-2 h-8 w-2/3" />
          <Skeleton className="mt-4 h-4 w-40" />
          <Skeleton className="mt-6 h-10 w-48" />
          <Skeleton className="mt-8 h-4 w-20" />
          <div className="mt-3 flex gap-2">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-10 w-20 rounded-xl" />)}</div>
          <div className="mt-8 grid grid-cols-2 gap-3"><Skeleton className="h-12 rounded-xl" /><Skeleton className="h-12 rounded-xl" /></div>
          <Skeleton className="mt-8 h-28 rounded-2xl" />
        </div>
      </div>
    </div>
  )
}

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

function StoreLayout() {
  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-ink focus:px-4 focus:py-2 focus:text-white">
        Skip to content
      </a>
      <ScrollToTop />
      <TopProgress />
      <Header />
      <main id="main" className="flex-1">
        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/products" element={<Products />} />
            <Route path="/category/:slug" element={<Products />} />
            <Route path="/product/:slug" element={<ProductDetail />} />
            <Route path="/cart" element={<Cart />} />
            <Route path="/checkout" element={<Checkout />} />
            <Route path="/order-success/:orderId" element={<OrderSuccess />} />
            <Route path="/login" element={<Login />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/register" element={<Register />} />
            <Route path="/orders" element={<Orders />} />
            <Route path="/account" element={<Account />} />
            <Route path="/track-order" element={<TrackOrder />} />
            <Route path="/wishlist" element={<Wishlist />} />
            <Route path="/page/:slug" element={<InfoPage />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </main>
      <Footer />
      <MobileNav />
      <CartDrawer />
      <Toasts />
      <WelcomePopup />
      <ChatWidget />
      <MetaPixel />
    </div>
  )
}
