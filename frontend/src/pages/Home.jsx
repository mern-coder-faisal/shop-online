import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronLeft, ChevronRight, Truck, ShieldCheck, RotateCcw, BadgePercent, Zap, ArrowRight, Star, Quote, Camera, Newspaper, Send, Play, Sparkles } from 'lucide-react'
import api, { imgUrl } from '../api'
import { useStore } from '../context/StoreContext'
import { ProductGrid } from '../components/ProductCard'
import { CategoryIcon } from '../lib/categoryIcons'
import { Ed, EdImg } from '../components/Editable'
import { useLang } from '../i18n'

function FadeIn({ children, className = '', delay = 0 }) {
  const ref = useRef(null)
  const [vis, setVis] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const ob = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { setVis(true); ob.disconnect() }
    }, { threshold: 0.06 })
    ob.observe(el)
    return () => ob.disconnect()
  }, [])
  return (
    <div
      ref={ref}
      className={`${className} transition-all duration-700 ease-out ${vis ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}
      style={{ transitionDelay: `${delay}ms` }}
    >
      {children}
    </div>
  )
}

function BannerSlider({ banners }) {
  const [i, setI] = useState(0)
  useEffect(() => {
    if (banners.length < 2) return
    const t = setInterval(() => setI((x) => (x + 1) % banners.length), 4000)
    return () => clearInterval(t)
  }, [banners.length])
  if (!banners.length) return null
  return (
    <div className="relative rounded-[28px] overflow-hidden h-64 sm:h-[300px] shadow-2xl ring-1 ring-gray-900/10">
      {banners.map((b, idx) => {
        const inner = (
          <>
            <img src={imgUrl(b.image)} alt={b.title} className="hidden sm:block w-full h-full object-cover" />
            <img src={imgUrl(b.imageMobile || b.image)} alt={b.title} className="sm:hidden w-full h-full object-cover" />
          </>
        )
        return (
          <div
            key={b._id}
            className={`absolute inset-0 transition-opacity duration-700 ${idx === i ? 'opacity-100' : 'opacity-0'}`}
          >
            {b.link ? (
              b.link.startsWith('http') ? (
                <a href={b.link} target="_blank" rel="noreferrer" className="block h-full">{inner}</a>
              ) : (
                <Link to={b.link} className="block h-full">{inner}</Link>
              )
            ) : (
              <div className="h-full">{inner}</div>
            )}
          </div>
        )
      })}
      {banners.length > 1 && (
        <>
          <button onClick={() => setI((i - 1 + banners.length) % banners.length)} className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/80 hover:bg-white shadow flex items-center justify-center text-gray-700 hidden sm:flex">
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button onClick={() => setI((i + 1) % banners.length)} className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/80 hover:bg-white shadow flex items-center justify-center text-gray-700 hidden sm:flex">
            <ChevronRight className="h-5 w-5" />
          </button>
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5">
            {banners.map((b, idx) => (
              <button
                key={b._id}
                onClick={() => setI(idx)}
                className={`h-2 rounded-full transition-all ${idx === i ? 'w-6 bg-white' : 'w-2 bg-white/50'}`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  )
}

function Countdown() {
  const { t } = useLang()
  const [t2, setT] = useState({ d: 2, h: 14, m: 32, s: 10 })
  useEffect(() => {
    const tick = () => {
      setT((prev) => {
        let { d, h, m, s } = prev
        s--
        if (s < 0) { s = 59; m-- }
        if (m < 0) { m = 59; h-- }
        if (h < 0) { h = 23; d-- }
        if (d < 0) { d = 2; h = 23; m = 59; s = 59 }
        return { d, h, m, s }
      })
    }
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [])
  const box = 'bg-white/10 backdrop-blur border border-white/20 rounded-xl px-3 py-2 text-center min-w-[52px]'
  const num = 'text-xl sm:text-2xl font-extrabold text-white tabular-nums'
  const lbl = 'text-[10px] uppercase tracking-wider text-gray-300'
  const cd = t2
  return (
    <div className="flex gap-2 justify-center">
      <div className={box}><div className={num}>{String(cd.d).padStart(2, '0')}</div><div className={lbl}>{t('home.countdown.days')}</div></div>
      <div className={box}><div className={num}>{String(cd.h).padStart(2, '0')}</div><div className={lbl}>{t('home.countdown.hours')}</div></div>
      <div className={box}><div className={num}>{String(cd.m).padStart(2, '0')}</div><div className={lbl}>{t('home.countdown.mins')}</div></div>
      <div className={box}><div className={num}>{String(cd.s).padStart(2, '0')}</div><div className={lbl}>{t('home.countdown.secs')}</div></div>
    </div>
  )
}

function FlashSale() {
  const { t } = useLang()
  return (
    <section className="mt-10 rounded-3xl overflow-hidden shadow-xl">
      <div className="grid grid-cols-1 lg:grid-cols-3">
        {/* Left — image bg + text */}
        <div className="relative h-56 lg:h-auto min-h-[220px] overflow-hidden">
          <EdImg k="home.flash.left" src="https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?w=800&q=80" alt="Flash deal" imgClassName="absolute inset-0 w-full h-full object-cover animate-[slowZoom_12s_ease-in-out_infinite_alternate]" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent" />
          <div className="absolute bottom-0 left-0 p-6 text-white">
            <div className="flex items-center gap-1.5 text-xs font-bold text-white mb-1">
              <Zap className="h-4 w-4" /> <Ed k="home.flash.badge1" className="text-white">{t('home.flash.badge1')}</Ed>
            </div>
            <h3 className="text-2xl font-extrabold"><Ed k="home.flash.title1">{t('home.flash.title1')}</Ed></h3>
            <p className="text-sm text-gray-300 mt-1"><Ed k="home.flash.sub1">{t('home.flash.sub1')}</Ed></p>
          </div>
        </div>

        {/* Center — countdown + CTA */}
        <div className="bg-gray-900 text-white p-8 flex flex-col items-center justify-center text-center relative overflow-hidden">
          <div className="absolute -top-16 -right-16 w-48 h-48 rounded-full bg-white/5 animate-pulse" />
          <div className="absolute -bottom-20 -left-10 w-56 h-56 rounded-full bg-white/5" />
          <div className="relative">
            <div className="text-xs font-bold tracking-[0.2em] text-gray-400 mb-2"><Ed k="home.flash.countdown" className="text-gray-400">{t('home.flash.countdown')}</Ed></div>
            <Countdown />
            <Link
              to="/products?featured=true"
              className="mt-6 inline-flex items-center gap-2 bg-white text-gray-900 font-extrabold px-8 py-3.5 rounded-xl hover:bg-gray-200 transition-all hover:scale-105 shadow-lg"
            >
              <Ed k="home.flash.shop" className="text-gray-900">{t('home.flash.shop')}</Ed> <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>

        {/* Right — image bg + text */}
        <div className="relative h-56 lg:h-auto min-h-[220px] overflow-hidden">
          <EdImg k="home.flash.right" src="https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=800&q=80" alt="Fashion sale" imgClassName="absolute inset-0 w-full h-full object-cover animate-[slowZoom_14s_ease-in-out_infinite_alternate-reverse]" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent" />
          <div className="absolute bottom-0 left-0 p-6 text-white">
            <div className="flex items-center gap-1.5 text-xs font-bold text-white mb-1">
              <BadgePercent className="h-4 w-4" /> <Ed k="home.flash.badge2" className="text-white">{t('home.flash.badge2')}</Ed>
            </div>
            <h3 className="text-2xl font-extrabold"><Ed k="home.flash.title2">{t('home.flash.title2')}</Ed></h3>
            <p className="text-sm text-gray-300 mt-1"><Ed k="home.flash.sub2">{t('home.flash.sub2')}</Ed></p>
          </div>
        </div>
      </div>
      <style>{`@keyframes slowZoom { from { transform: scale(1) } to { transform: scale(1.08) } }`}</style>
    </section>
  )
}

function CtaSection() {
  const { t } = useLang()
  return (
    <section className="mt-10 rounded-3xl bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 text-white p-8 sm:p-12 relative overflow-hidden">
      <div className="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-white/5" />
      <div className="absolute -bottom-32 -left-16 w-80 h-80 rounded-full bg-white/5" />
      <div className="relative flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="text-center md:text-left">
          <h2 className="text-2xl sm:text-3xl font-extrabold"><Ed k="home.cta.title">{t('home.cta.title2')}</Ed></h2>
          <p className="text-gray-300 mt-2"><Ed k="home.cta.sub">{t('home.cta.sub2')} <span className="font-bold text-white bg-white/10 px-2 py-0.5 rounded">WELCOME10</span></Ed></p>
        </div>
        <div className="flex gap-3 shrink-0">
          <Link to="/register" className="bg-white text-gray-900 font-bold px-7 py-3.5 rounded-xl hover:bg-gray-200 transition-colors">
            <Ed k="home.cta.signup">{t('home.cta.signup2')}</Ed>
          </Link>
          <Link to="/products" className="border border-white/30 hover:bg-white/10 font-bold px-7 py-3.5 rounded-xl transition-colors">
            <Ed k="home.cta.shop">{t('home.cta.shop2')}</Ed>
          </Link>
        </div>
      </div>
    </section>
  )
}

const SECTION_TITLE_KEYS = {
  'Best Sellers': 'home.bestSellers',
  'Featured Products': 'home.featured',
  'Deals & Discounts': 'home.dealsTitle',
  'New Arrivals': 'home.newArrivals',
}

function Section({ title, link, dark, children }) {
  const { t } = useLang()
  return (
    <section className={`mt-10 rounded-3xl border p-4 sm:p-6 ${dark ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-100 shadow-sm'}`}>
      <div className="flex items-center justify-between mb-5">
        <h2 className={`text-xl sm:text-2xl font-extrabold flex items-center gap-3 tracking-tight ${dark ? 'text-white' : 'text-gray-900'}`}>
          <span className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${dark ? 'bg-white/10 text-white' : 'bg-gray-900 text-white'}`}>
            <Sparkles className="h-4 w-4" />
          </span>
          <Ed k={`home.title.${title}`}>{t(SECTION_TITLE_KEYS[title] || 'home.featured')}</Ed>
        </h2>
        {link && (
          <Link
            to={link}
            className={`group shrink-0 text-xs sm:text-sm font-bold px-4 py-2 rounded-full border transition-all flex items-center gap-1.5 ${
              dark
                ? 'border-white/25 text-white hover:bg-white hover:text-gray-900'
                : 'border-gray-200 text-gray-500 hover:bg-gray-900 hover:text-white hover:border-gray-900'
            }`}
          >
            {t('home.viewAll')} <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </Link>
        )}
      </div>
      {children}
    </section>
  )
}

export default function Home() {
  const { categories } = useStore()
  const { t, lang } = useLang()
  const [banners, setBanners] = useState([])
  const [featured, setFeatured] = useState([])
  const [isNew, setIsNew] = useState([])
  const [popular, setPopular] = useState([])
  const [deals, setDeals] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      api.get('/banners'),
      api.get('/products/home'),
    ]).then(([b, h]) => {
      setBanners(b.data)
      setFeatured(h.data.featured)
      setIsNew(h.data.isNew)
      setPopular(h.data.popular)
      setDeals(h.data.deals)
      setLoading(false)
    }).catch(() => setLoading(false))
  }, [])

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 pb-24 lg:pb-6 bg-[radial-gradient(circle,#e5e7eb_1px,transparent_1px)] [background-size:22px_22px]">
      <FadeIn><BannerSlider banners={banners} /></FadeIn>

      {/* Trust strip — single sleek bar */}
      <FadeIn delay={60}>
        <div className="mt-5 rounded-2xl border border-gray-100 bg-white px-4 sm:px-6 py-4 grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-0 sm:divide-x sm:divide-gray-100">
          {[
            { icon: Truck, text: t('home.trust1t'), sub: t('home.trustSub1') },
            { icon: ShieldCheck, text: t('home.trust2t'), sub: t('home.trustSub2') },
            { icon: RotateCcw, text: t('home.trust3t'), sub: t('home.trustSub3') },
            { icon: BadgePercent, text: t('home.trust4t'), sub: t('home.trustSub4') },
          ].map((t2, i) => (
            <div key={i} className="flex items-center gap-3 justify-center sm:justify-start">
              <t2.icon className="h-6 w-6 text-gray-900 shrink-0" />
              <div className="min-w-0">
                <div className="text-sm font-bold text-gray-900"><Ed k={`home.trust.${i}.text`}>{t2.text}</Ed></div>
                <div className="text-[11px] text-gray-400 truncate"><Ed k={`home.trust.${i}.sub`}>{t2.sub}</Ed></div>
              </div>
            </div>
          ))}
        </div>
      </FadeIn>

      {/* Category circles */}
      <FadeIn delay={100}>
        <div className="mt-6 bg-white rounded-3xl border border-gray-100 p-4 sm:p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4 px-1">
            <h3 className="font-extrabold text-gray-900 tracking-tight"><Ed k="home.shopByCategory">{t('home.shopByCategory')}</Ed></h3>
            <Link to="/products" className="text-xs font-bold text-gray-400 hover:text-gray-900 transition-colors">{t('home.viewAll')} →</Link>
          </div>
          <div className="flex gap-3 overflow-x-auto pb-1">
          {categories.map((c) => (
            <Link
              key={c._id}
              to={`/category/${c.slug}`}
              className="flex flex-col items-center gap-1.5 shrink-0 w-20 group"
            >
              <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-gray-100 group-hover:border-primary group-hover:shadow-md transition-all">
                {c.image ? (
                  <img src={c.image} alt={c.name} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300" />
                ) : (
                  <div className="w-full h-full bg-gray-100 text-primary flex items-center justify-center">
                    <CategoryIcon slug={c.slug} className="h-6 w-6" />
                  </div>
                )}
              </div>
              <span className="block text-xs text-gray-600 text-center leading-tight group-hover:text-primary whitespace-nowrap overflow-hidden text-ellipsis w-full">
                {c.name}
              </span>
            </Link>
          ))}
          </div>
        </div>
      </FadeIn>

      {/* Best sellers — dark contrast, first product section */}
      <FadeIn><Section title={t('home.bestSellers')} link="/products?sort=popular" dark>
        <ProductGrid products={popular} loading={loading} />
      </Section></FadeIn>

      {/* Featured */}
      <FadeIn delay={40}><Section title={t('home.featured')} link="/products?featured=true">
        <ProductGrid products={featured} loading={loading} />
      </Section></FadeIn>

      {/* Deals & Discounts */}
      <FadeIn delay={80}><Section title={t('home.dealsTitle')} link="/products?deals=true">
        <ProductGrid products={deals} loading={loading} />
      </Section></FadeIn>

      {/* Flash sale — full width 3-col with countdown */}
      <FadeIn delay={100}><FlashSale /></FadeIn>

      {/* New arrivals */}
      <FadeIn><Section title={t('home.newArrivals')} link="/products?isNew=true">
        <ProductGrid products={isNew} loading={loading} />
      </Section></FadeIn>

      {/* Video grid — dark section */}
      <FadeIn>
      <section className="mt-10 bg-gray-900 rounded-3xl border border-gray-800 p-4 sm:p-6">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-xl sm:text-2xl font-extrabold text-white flex items-center gap-3 tracking-tight">
            <span className="w-9 h-9 rounded-xl bg-white/10 text-white flex items-center justify-center shrink-0">
              <Play className="h-4 w-4" fill="currentColor" />
            </span>
            <Ed k="home.videos.title">{t('home.videos')}</Ed>
          </h2>
          <span className="text-sm text-gray-500 font-medium"><Ed k="home.videos.sub">{t('home.ourCollection')}</Ed></span>
        </div>
        <div className="grid grid-cols-12 gap-3">
          {/* Row 1 — 3 videos */}
          {['ForBiggerBlazes', 'ForBiggerEscapes', 'ForBiggerFun'].map((v, i) => (
            <div key={v} className="col-span-12 sm:col-span-6 lg:col-span-4 relative aspect-video rounded-2xl overflow-hidden bg-gray-900 group">
              <img src={`https://picsum.photos/seed/vid${i}/640/360`} alt="" className="absolute inset-0 w-full h-full object-cover" />
              <video src={`https://storage.googleapis.com/gtv-videos-bucket/sample/${v}.mp4`} poster={`https://picsum.photos/seed/vid${i}/640/360`} autoPlay muted loop playsInline className="relative w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="relative">
                  <span className="absolute inset-0 rounded-full bg-white/30 animate-ping" style={{ animationDuration: '2s' }} />
                  <span className="relative w-14 h-14 rounded-full bg-white/90 backdrop-blur flex items-center justify-center shadow-xl">
                    <Play className="h-6 w-6 text-gray-900 ml-0.5" fill="currentColor" />
                  </span>
                </div>
              </div>
              <div className="absolute bottom-2.5 left-3 text-white text-xs font-bold opacity-0 group-hover:opacity-100 transition-opacity">{t('home.collection')} 0{i + 1}</div>
            </div>
          ))}
          {/* Row 2 — 2 videos, bigger */}
          {['ForBiggerJoyrides', 'ForBiggerMeltdowns'].map((v, i) => (
            <div key={v} className="col-span-12 md:col-span-6 relative aspect-[16/9] rounded-2xl overflow-hidden bg-gray-900 group">
              <img src={`https://picsum.photos/seed/vid${i + 3}/800/450`} alt="" className="absolute inset-0 w-full h-full object-cover" />
              <video src={`https://storage.googleapis.com/gtv-videos-bucket/sample/${v}.mp4`} poster={`https://picsum.photos/seed/vid${i + 3}/800/450`} autoPlay muted loop playsInline className="relative w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="relative">
                  <span className="absolute inset-0 rounded-full bg-white/30 animate-ping" style={{ animationDuration: '2.2s' }} />
                  <span className="relative w-16 h-16 rounded-full bg-white/90 backdrop-blur flex items-center justify-center shadow-xl">
                    <Play className="h-7 w-7 text-gray-900 ml-0.5" fill="currentColor" />
                  </span>
                </div>
              </div>
              <div className="absolute bottom-2.5 left-3 text-white text-xs font-bold opacity-0 group-hover:opacity-100 transition-opacity">{t('home.feature')} 0{i + 4}</div>
            </div>
          ))}
          {/* Row 3 — 4 videos, smaller */}
          {['SubaruOutbackOnStreetAndDirt', 'ElephantsDream', 'Sintel', 'TearsOfSteel'].map((v, i) => (
            <div key={v} className="col-span-6 sm:col-span-3 relative aspect-[4/3] rounded-2xl overflow-hidden bg-gray-900 group">
              <img src={`https://picsum.photos/seed/vid${i + 5}/400/300`} alt="" className="absolute inset-0 w-full h-full object-cover" />
              <video src={`https://storage.googleapis.com/gtv-videos-bucket/sample/${v}.mp4`} poster={`https://picsum.photos/seed/vid${i + 5}/400/300`} autoPlay muted loop playsInline className="relative w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="relative">
                  <span className="absolute inset-0 rounded-full bg-white/30 animate-ping" style={{ animationDuration: '1.8s' }} />
                  <span className="relative w-11 h-11 rounded-full bg-white/90 backdrop-blur flex items-center justify-center shadow-xl">
                    <Play className="h-5 w-5 text-gray-900 ml-0.5" fill="currentColor" />
                  </span>
                </div>
              </div>
              <div className="absolute bottom-2 left-2.5 text-white text-[10px] font-bold opacity-0 group-hover:opacity-100 transition-opacity">{t('home.newBadge')} 0{i + 6}</div>
            </div>
          ))}
        </div>
        <style>{`@keyframes vidIn { from { opacity: 0; transform: translateY(16px) } to { opacity: 1; transform: none } } .vid-grid > div { animation: vidIn .5s ease-out both }`}</style>
      </section>
      </FadeIn>

      {/* Testimonials */}
      <FadeIn>
      <section className="mt-10 bg-white rounded-3xl border border-gray-100 shadow-sm p-4 sm:p-6">
        <h2 className="text-xl sm:text-2xl font-extrabold text-gray-900 flex items-center gap-3 tracking-tight mb-5">
          <span className="w-9 h-9 rounded-xl bg-gray-900 text-white flex items-center justify-center shrink-0">
            <Quote className="h-4 w-4" />
          </span>
          <Ed k="home.reviews.title">{t('home.reviewsTitle')}</Ed>
        </h2>
        {/* Infinite auto-slide — cards of mixed sizes */}
        <div className="overflow-hidden">
          <div className="flex gap-4 w-max animate-[marquee_30s_linear_infinite] hover:[animation-play-state:paused]">
            {[...Array(2)].map((_, dup) =>
              [
                { name: 'Rahim Uddin', city: 'Dhaka', img: 'https://i.pravatar.cc/100?img=12', text: 'অসাধারণ সার্ভিস! অর্ডারের ২ দিনে পণ্য পেয়ে গেছি। প্যাকেজিং খুব ভালো ছিল, courier ও cooperation করেছে।', textEn: 'Amazing service! Got my order in 2 days. Packaging was great and the courier was very cooperative.', rating: 5, wide: true },
                { name: 'Fatema', city: 'CTG', img: 'https://i.pravatar.cc/100?img=45', text: 'দাম সবার চেয়ে কম, quality দারুণ!', textEn: 'Lowest price anywhere, amazing quality!', rating: 5, wide: false },
                { name: 'Tanvir Hasan', city: 'Sylhet', img: 'https://i.pravatar.cc/100?img=33', text: 'Customer support দারুণ, যেকোনো সমস্যা হলে সাথে সাথে সমাধান দিয়ে দেয়।recommend to everyone!', textEn: 'Great customer support — they solve any issue instantly. Highly recommended!', rating: 4, wide: true },
                { name: 'Nusrat Jahan', city: 'Rajshahi', img: 'https://i.pravatar.cc/100?img=5', text: 'ভালো জিনিস, আবার আসবো!', textEn: 'Great products, will order again!', rating: 5, wide: false },
                { name: 'Arif Chowdhury', city: 'Khulna', img: 'https://i.pravatar.cc/100?img=68', text: 'Delivery fast, product authentic. ৫ স্টার দিতেছি!', textEn: 'Fast delivery, authentic product. 5 stars!', rating: 5, wide: false },
                { name: 'Mehjabin Ara', city: 'Barisal', img: 'https://i.pravatar.cc/100?img=24', text: 'একদম premium shopping experience — easy return policy ও bls.', textEn: 'Truly premium shopping experience — easy returns and fast delivery.', rating: 4, wide: true },
              ].map((t, i) => (
                <div
                  key={`${dup}-${i}`}
                  className={`bg-white rounded-2xl border border-gray-200/80 p-5 shrink-0 hover:shadow-lg transition-shadow ${t.wide ? 'w-[340px] sm:w-[420px]' : 'w-[260px] sm:w-[300px]'}`}
                >
                  <Quote className="h-6 w-6 text-gray-300 mb-2" />
                  <div className="flex text-gray-900 mb-2">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star key={s} className={`h-3.5 w-3.5 ${s <= t.rating ? 'fill-current' : 'text-gray-200'}`} />
                    ))}
                  </div>
                  <p className="text-sm text-gray-600 leading-relaxed line-clamp-3">"{lang === 'bn' ? t.text : (t.textEn || t.text)}"</p>
                  <div className="mt-3 flex items-center gap-2.5">
                    <img src={t.img} alt={t.name} className="w-9 h-9 rounded-full object-cover border border-gray-200" />
                    <div>
                      <div className="text-sm font-bold text-gray-900">{t.name}</div>
                      <div className="text-[11px] text-gray-400">{t.city}</div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
        <style>{`@keyframes marquee { from { transform: translateX(0) } to { transform: translateX(-50%) } }`}</style>
      </section>
      </FadeIn>

      {/* Brand strip */}
      <FadeIn>
      <section className="mt-10 bg-white rounded-3xl border border-gray-100 shadow-sm px-4 py-8 sm:py-10">
        <div className="text-center text-xs font-bold text-gray-400 uppercase tracking-[0.2em] mb-4"><Ed k="home.brands">{t('home.brands')}</Ed></div>
        <div className="flex items-center justify-center gap-8 sm:gap-14 flex-wrap px-4">
          {['Apple', 'Samsung', 'Sony', 'HP', 'Xiaomi', 'Philips', 'RFL', 'Singer'].map((b) => (
            <span key={b} className="text-lg sm:text-xl font-extrabold text-gray-300 hover:text-gray-700 transition-colors cursor-default tracking-tight">{b}</span>
          ))}
        </div>
      </section>
      </FadeIn>

      {/* Instagram gallery */}
      <FadeIn>
      <section className="mt-10 bg-white rounded-3xl border border-gray-100 shadow-sm p-4 sm:p-6">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-xl sm:text-2xl font-extrabold text-gray-900 flex items-center gap-3 tracking-tight">
            <span className="w-9 h-9 rounded-xl bg-gray-900 text-white flex items-center justify-center shrink-0">
              <Camera className="h-4 w-4" />
            </span>
            <Ed k="home.look.title">{t('home.shopTheLook')}</Ed>
          </h2>
          <span className="text-sm text-gray-400 font-medium"><Ed k="home.look.handle">@shopbd</Ed></span>
        </div>
        <div className="space-y-2">
          {[0, 1].map((row) => (
            <div key={row} className="relative overflow-hidden py-1">
              {/* edge shadows */}
              <div className="absolute left-0 top-0 bottom-0 w-16 bg-gradient-to-r from-white to-transparent z-10 pointer-events-none" />
              <div className="absolute right-0 top-0 bottom-0 w-16 bg-gradient-to-l from-white to-transparent z-10 pointer-events-none" />
              <div
                className="flex gap-2 w-max animate-[marquee_30s_linear_infinite]"
                style={{ animationDirection: row === 0 ? 'normal' : 'reverse' }}
              >
                {[...Array(2)].map((_, dup) =>
                  Array.from({ length: 6 }).map((_, i) => {
                    const idx = (i + row * 3) % 12
                    return (
                      <Link
                        key={`${dup}-${i}`}
                        to="/products"
                        className={`relative aspect-[4/3] w-40 sm:w-52 shrink-0 rounded-xl overflow-hidden bg-gray-100 group ${i % 3 === 1 ? 'mt-4' : ''}`}
                      >
                        <img
                          src={`https://picsum.photos/seed/look${idx}/400/300`}
                          alt=""
                          loading="lazy"
                          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                        />
                        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors flex items-center justify-center opacity-0 group-hover:opacity-100">
                          <Camera className="h-6 w-6 text-white" />
                        </div>
                      </Link>
                    )
                  })
                )}
              </div>
            </div>
          ))}
        </div>
      </section>
      </FadeIn>

      {/* Newsletter */}
      <FadeIn>
      <section className="mt-10 rounded-3xl bg-gradient-to-br from-gray-900 to-gray-800 text-white p-8 sm:p-12 text-center relative overflow-hidden">
        <div className="absolute -top-20 -left-20 w-64 h-64 rounded-full bg-white/5" />
        <div className="absolute -bottom-24 -right-16 w-72 h-72 rounded-full bg-white/5" />
        <div className="relative">
          <Newspaper className="h-10 w-10 mx-auto mb-3 text-gray-400" />
          <h2 className="text-2xl sm:text-3xl font-extrabold"><Ed k="home.newsletter.title">{t('home.newsletter')}</Ed></h2>
          <p className="text-gray-400 mt-2 text-sm"><Ed k="home.newsletter.sub">{t('home.newsletterSub')}</Ed></p>
          <form
            onSubmit={(e) => { e.preventDefault(); e.target.reset(); alert(t('home.subscribed')) }}
            className="mt-6 flex max-w-md mx-auto gap-2"
          >
            <input
              type="email" required placeholder={t('home.emailPlaceholder')}
              className="flex-1 px-4 py-3 rounded-xl bg-white/10 border border-white/20 text-white placeholder-gray-500 outline-none focus:border-white/50 text-sm"
            />
            <button className="bg-white text-gray-900 font-bold px-5 py-3 rounded-xl hover:bg-gray-200 transition-colors flex items-center gap-1.5">
              <Send className="h-4 w-4" /> {t('home.subscribe')}
            </button>
          </form>
        </div>
      </section>
      </FadeIn>

    </div>
  )
}
