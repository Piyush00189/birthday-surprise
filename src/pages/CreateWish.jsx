import { useState } from 'react'
import { motion } from 'motion/react'
import { Cake, Gift, Heart, Copy, Check, Sparkles, ImagePlus } from 'lucide-react'
import { supabase, isConfigured } from '../lib/supabase.js'

const QUOTES = [
  'Another year older, another year more amazing. Happy Birthday! 🎉',
  'May your day be as sweet as you are. 🍰',
  'Wishing you a day filled with love, laughter and cake! 💖',
  'You make the world brighter just by being in it. ✨',
]

export default function CreateWish() {
  const [form, setForm] = useState({ wisher: '', receiver: '', dob: '', message: '' })
  const [photo, setPhoto] = useState(null)
  const [loading, setLoading] = useState(false)
  const [link, setLink] = useState('')
  const [copied, setCopied] = useState(false)
  const [error, setError] = useState('')

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    if (!isConfigured) {
      setError('Supabase is not configured. Add your keys to .env.local')
      return
    }
    setLoading(true)
    try {
      let photo_url = null
      if (photo) {
        const path = `${crypto.randomUUID()}-${photo.name.replace(/[^a-zA-Z0-9.]/g, '_')}`
        const { error: upErr } = await supabase.storage.from('wish-photos').upload(path, photo)
        if (upErr) throw upErr
        photo_url = supabase.storage.from('wish-photos').getPublicUrl(path).data.publicUrl
      }
      const { data, error: insErr } = await supabase
        .from('wishes')
        .insert({
          wisher_name: form.wisher.trim(),
          receiver_name: form.receiver.trim(),
          dob: form.dob,
          message: form.message.trim(),
          photo_url,
        })
        .select('id')
        .single()
      if (insErr) throw insErr
      setLink(`${window.location.origin}/wish/${data.id}`)
    } catch (err) {
      setError(err.message || 'Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  async function copyLink() {
    await navigator.clipboard.writeText(link)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const inputCls =
    'w-full rounded-xl border border-pink-200 bg-white/80 px-4 py-3 outline-none focus:ring-2 focus:ring-pink-400'

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-lg rounded-3xl bg-white/70 backdrop-blur p-6 sm:p-8 shadow-xl"
      >
        <div className="text-center mb-6">
          <motion.div animate={{ rotate: [0, -10, 10, 0] }} transition={{ repeat: Infinity, duration: 3 }}>
            <Cake className="mx-auto text-pink-500" size={48} />
          </motion.div>
          <h1 className="font-script text-3xl text-pink-600 mt-2">Birthday Surprise</h1>
          <p className="text-sm text-fuchsia-900/70">Create a magical wish and share the link 💌</p>
        </div>

        {!link ? (
          <form onSubmit={handleSubmit} className="space-y-4">
            <input required className={inputCls} placeholder="Your name (wisher)" value={form.wisher} onChange={set('wisher')} />
            <input required className={inputCls} placeholder="Birthday person's name" value={form.receiver} onChange={set('receiver')} />
            <div>
              <label className="text-sm ml-1">Birthday person's date of birth</label>
              <input required type="date" className={inputCls} value={form.dob} onChange={set('dob')} />
            </div>
            <textarea
              required
              rows={4}
              className={inputCls}
              placeholder="Write a cute message or quote..."
              value={form.message}
              onChange={set('message')}
            />
            <div className="flex flex-wrap gap-2">
              {QUOTES.map((q) => (
                <button
                  type="button"
                  key={q}
                  onClick={() => setForm({ ...form, message: q })}
                  className="text-xs rounded-full bg-pink-100 hover:bg-pink-200 px-3 py-1 flex items-center gap-1"
                >
                  <Sparkles size={12} /> {q.slice(0, 22)}…
                </button>
              ))}
            </div>
            <label className="flex items-center gap-2 text-sm cursor-pointer text-fuchsia-900/80">
              <ImagePlus size={18} />
              {photo ? photo.name : 'Add a photo (optional)'}
              <input type="file" accept="image/*" hidden onChange={(e) => setPhoto(e.target.files[0] || null)} />
            </label>
            {error && <p className="text-red-600 text-sm">{error}</p>}
            <button
              disabled={loading}
              className="w-full rounded-xl bg-gradient-to-r from-pink-500 to-fuchsia-600 text-white font-semibold py-3 flex items-center justify-center gap-2 disabled:opacity-60"
            >
              <Gift size={18} /> {loading ? 'Creating...' : 'Create Wish Link'}
            </button>
          </form>
        ) : (
          <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="text-center space-y-4">
            <Heart className="mx-auto text-pink-500" size={40} />
            <p className="font-medium">Your wish is ready! Send this link 🎁</p>
            <div className="break-all rounded-xl bg-pink-50 border border-pink-200 p-3 text-sm">{link}</div>
            <button
              onClick={copyLink}
              className="rounded-xl bg-pink-500 text-white px-5 py-2 inline-flex items-center gap-2"
            >
              {copied ? <Check size={16} /> : <Copy size={16} />} {copied ? 'Copied!' : 'Copy link'}
            </button>
            <a
              href={`https://wa.me/?text=${encodeURIComponent('I made a birthday surprise for you 🎂 ' + link)}`}
              target="_blank"
              rel="noreferrer"
              className="block text-sm text-fuchsia-700 underline"
            >
              Share on WhatsApp
            </a>
            <button onClick={() => { setLink(''); setForm({ wisher: '', receiver: '', dob: '', message: '' }); setPhoto(null) }} className="block mx-auto text-sm underline">
              Create another
            </button>
          </motion.div>
        )}
      </motion.div>
    </div>
  )
}