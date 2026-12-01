import { useEffect, useState } from 'react'
import api from '../../api'
import { useStore } from '../../context/StoreContext'
import ImageUploadField from '../../components/admin/ImageUploadField'
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card'
import { Button } from '../../components/ui/button'
import { Input } from '../../components/ui/input'
import { Crosshair, Save, KeyRound } from 'lucide-react'

export default function AdminSettings() {
  const { setSettings } = useStore()
  const [pixelId, setPixelId] = useState('')
  const [inside, setInside] = useState(60)
  const [outside, setOutside] = useState(100)
  const [siteName, setSiteName] = useState('')
  const [logoUrl, setLogoUrl] = useState('')
  const [faviconUrl, setFaviconUrl] = useState('')
  const [saved, setSaved] = useState(false)

  // Password change
  const [curPw, setCurPw] = useState('')
  const [newPw, setNewPw] = useState('')
  const [newPw2, setNewPw2] = useState('')
  const [pwMsg, setPwMsg] = useState('')

  useEffect(() => {
    api.get('/settings/public').then((r) => {
      setPixelId(r.data.metaPixelId || '')
      setInside(r.data.deliveryInside || 60)
      setOutside(r.data.deliveryOutside || 100)
      setSiteName(r.data.siteName || '')
      setLogoUrl(r.data.logoUrl || '')
      setFaviconUrl(r.data.faviconUrl || '')
    }).catch(() => {})
  }, [])

  const save = async () => {
    await api.put('/settings', {
      metaPixelId: pixelId,
      deliveryInside: inside,
      deliveryOutside: outside,
      siteName,
      logoUrl,
      faviconUrl,
    })
    setSettings((s) => ({ ...s, siteName, logoUrl, faviconUrl }))
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  const changePassword = async () => {
    setPwMsg('')
    if (newPw.length < 6) return setPwMsg('Password must be at least 6 characters')
    if (newPw !== newPw2) return setPwMsg('Passwords do not match')
    try {
      await api.put('/auth/password', { currentPassword: curPw, password: newPw })
      setPwMsg('Password updated successfully')
      setCurPw(''); setNewPw(''); setNewPw2('')
    } catch (err) {
      setPwMsg(err.response?.data?.message || 'Failed to update password')
    }
  }

  return (
    <div className="max-w-2xl space-y-4">
      <h1 className="text-xl font-extrabold">Settings</h1>

      <Card>
        <CardHeader><CardTitle>Branding</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label className="text-xs font-bold text-gray-500">Site Name</label>
            <Input className="mt-1" placeholder="e.g. ShopBD" value={siteName} onChange={(e) => setSiteName(e.target.value)} />
          </div>
          <ImageUploadField
            label="Logo"
            value={logoUrl}
            onChange={setLogoUrl}
            hint="Header e dekhabe — PNG/SVG recommended, transparent background best"
          />
          <ImageUploadField
            label="Favicon (Site Icon)"
            value={faviconUrl}
            onChange={setFaviconUrl}
            previewClass="h-10 w-10 object-contain rounded border border-gray-200 bg-white"
            hint="Browser tab e dekhabe — square image recommended (e.g. 64×64)"
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="flex items-center gap-2"><Crosshair className="h-5 w-5" /> Meta Pixel</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-gray-500">
            Meta (Facebook) Pixel ID বসালে automatically সব page e pixel load হবে এবং PageView, ViewContent, AddToCart, InitiateCheckout, Purchase events fire হবে।
          </p>
          <Input
            placeholder="e.g. 1234567890123456"
            value={pixelId}
            onChange={(e) => setPixelId(e.target.value)}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Delivery Charge</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-gray-500">ঢাকার ভিতরে ও বাহিরে ডেলিভারি চার্জ — checkout e customer ei charge টা দেখাবে। ৳2000+ order এ FREE থাকবে।</p>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold text-gray-500">ঢাকার ভিতরে (৳)</label>
              <Input type="number" min="0" value={inside} onChange={(e) => setInside(Number(e.target.value))} />
            </div>
            <div>
              <label className="text-xs font-bold text-gray-500">ঢাকার বাইরে (৳)</label>
              <Input type="number" min="0" value={outside} onChange={(e) => setOutside(Number(e.target.value))} />
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="flex gap-2">
        <Button onClick={save} className="bg-gray-900 hover:bg-black"><Save className="h-4 w-4" /> {saved ? 'Saved!' : 'Save Settings'}</Button>
      </div>

      <Card>
        <CardHeader><CardTitle className="flex items-center gap-2"><KeyRound className="h-5 w-5" /> Change Password</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-gray-500">আপনার admin password পরিবর্তন করুন।</p>
          <Input type="password" placeholder="Current password" value={curPw} onChange={(e) => setCurPw(e.target.value)} />
          <Input type="password" placeholder="New password (min 6 characters)" value={newPw} onChange={(e) => setNewPw(e.target.value)} />
          <Input type="password" placeholder="Confirm new password" value={newPw2} onChange={(e) => setNewPw2(e.target.value)} />
          {pwMsg && <p className={`text-sm ${pwMsg.includes('success') ? 'text-emerald-600' : 'text-red-600'}`}>{pwMsg}</p>}
          <Button onClick={changePassword} variant="outline">Update Password</Button>
        </CardContent>
      </Card>
    </div>
  )
}
