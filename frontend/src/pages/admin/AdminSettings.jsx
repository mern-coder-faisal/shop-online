import { useEffect, useState } from 'react'
import api from '../../api'
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card'
import { Button } from '../../components/ui/button'
import { Input } from '../../components/ui/input'
import { Crosshair } from 'lucide-react'

export default function AdminSettings() {
  const [pixelId, setPixelId] = useState('')
  const [inside, setInside] = useState(60)
  const [outside, setOutside] = useState(100)
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    api.get('/settings/public').then((r) => {
      setPixelId(r.data.metaPixelId || '')
      setInside(r.data.deliveryInside || 60)
      setOutside(r.data.deliveryOutside || 100)
    }).catch(() => {})
  }, [])

  const save = async () => {
    await api.put('/settings', { metaPixelId: pixelId, deliveryInside: inside, deliveryOutside: outside })
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  return (
    <div className="max-w-2xl space-y-4">
      <h1 className="text-xl font-extrabold">Settings</h1>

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
          <Button onClick={save} className="bg-gray-900 hover:bg-black">{saved ? 'Saved!' : 'Save Settings'}</Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Delivery Charge</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-gray-500">ঢাকার ভিতরে ও বাহিরে ডেলিভারি চার্জ —esian charge টা customer checkout e দেখাবে। ৳2000+ order এ FREE থাকবে।</p>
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
    </div>
  )
}
