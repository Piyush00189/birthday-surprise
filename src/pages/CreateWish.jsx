import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ChevronLeft, ChevronRight, Eye, Copy, Check, Upload, Mic, Square, Trash2, RotateCcw } from 'lucide-react'
import { supabase, isConfigured } from '../lib/supabase.js'
import ViewWish, { THEMES } from './ViewWish.jsx'

const RELATIONS = [
  ['👰', 'Wife'], ['🤵', 'Husband'], ['💖', 'Girlfriend'], ['💙', 'Boyfriend'], ['🌸', 'Mother'],
  ['👨', 'Father'], ['🎀', 'Sister'], ['🤝', 'Brother'], ['🫂', 'Friend'], ['✏️', 'Someone else'],
]

const WISHES = {
  love: ["You're my favourite notification. 💖", "Some people are sunshine. You're the whole sky.", "I'd choose you. Again. Every single time.", 'Here is to growing old together. 🥂'],
  parent: ['Everything good in me started with you.', 'Thank you for every sacrifice I never noticed.', 'My first home will always be you. 🏡', 'May you get back all the love you give.'],
  sibling: ["You'd fight the whole world for me, and I know it.", 'My first friend and my forever partner in crime.', 'I will always steal your food. With love. 🍕', 'So proud to call you mine.'],
  friend: ["You're the family I got to choose.", 'Life is funnier with you in it. 😂', 'Thank you for staying, always.', "Here's to a hundred more memories. 🎉"],
}
const groupOf = (r) =>
  ['Wife', 'Husband', 'Girlfriend', 'Boyfriend'].includes(r) ? 'love'
  : ['Mother', 'Father'].includes(r) ? 'parent'
  : ['Sister', 'Brother'].includes(r) ? 'sibling' : 'friend'

const LETTERS = [
  'May this year bring you everything you give to everyone else. Happy birthday! 💛',
  'Happy birthday to the person who makes my world brighter every single day! 🎂',
  'Another year older, another year more amazing. I am so lucky to know you. ✨',
]

const EMPTY = { theme: 'pastel', receiver: '', relation: '', dob: '', wishes: [], message: '', lastLine: '', wisher: '' }
const DRAFT = 'birthday-draft'
const loadDraft = () => {
  try { return { ...EMPTY, ...JSON.parse(localStorage.getItem(DRAFT) || '{}') } } catch { return EMPTY }
}

// Always shows dd/mm/yyyy, whatever the phone's region is. Stores yyyy-mm-dd.
function DateInput({ value, onChange, max, className }) {
  const [text, setText] = useState(() => (value ? value.split('-').reverse().join('/') : ''))
  const [bad, setBad] = useState('')

  function toIso(digits) {
    if (digits.length < 8) return { iso: '', err: '' }
    const d = +digits.slice(0, 2), m = +digits.slice(2, 4), y = +digits.slice(4)
    const dt = new Date(y, m - 1, d)
    if (y < 1900 || dt.getFullYear() !== y || dt.getMonth() !== m - 1 || dt.getDate() !== d)
      return { iso: '', err: 'Please enter a valid date.' }
    const iso = `${digits.slice(4)}-${digits.slice(2, 4)}-${digits.slice(0, 2)}`
    if (iso > max) return { iso: '', err: 'Birth date cannot be in the future.' }
    return { iso, err: '' }
  }

  function handle(e) {
    const digits = e.target.value.replace(/\D/g, '').slice(0, 8)
    setText(
      digits.length > 4 ? `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`
      : digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}`
      : digits
    )
    const { iso, err } = toIso(digits)
    setBad(err)
    onChange(iso)
  }

  return (
    <div>
      <input
        type="text"
        inputMode="numeric"
        autoComplete="bday"
        autoFocus
        aria-label="Date of birth"
        placeholder="dd/mm/yyyy"
        maxLength={10}
        value={text}
        onChange={handle}
        className={className}
      />
      {bad && <p className="mt-2 text-sm text-red-600">{bad}</p>}
    </div>
  )
}

function VoiceRecorder({ voice, setVoice, onError, setBusy }) {
  const rec = useRef(null)
  const [recording, setRecording] = useState(false)
  const url = useMemo(() => voice && URL.createObjectURL(voice), [voice])
  useEffect(() => () => { url && URL.revokeObjectURL(url) }, [url])
  useEffect(() => () => {
    const r = rec.current
    if (r && r.state !== 'inactive') r.stop()
    setBusy(false)
  }, [setBusy])

  async function start() {
    onError('')
    let stream
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const type = ['audio/mp4', 'audio/webm'].find((t) => MediaRecorder.isTypeSupported(t))
      const r = new MediaRecorder(stream, type ? { mimeType: type } : undefined)
      const chunks = []
      r.ondataavailable = (e) => chunks.push(e.data)
      r.onstop = () => {
        stream.getTracks().forEach((t) => t.stop())
        setVoice(new Blob(chunks, { type: r.mimeType }))
        setRecording(false)
        setBusy(false)
      }
      rec.current = r
      r.start()
      setRecording(true)
      setBusy(true)
    } catch {
      stream?.getTracks().forEach((t) => t.stop())
      onError('Could not use the microphone. Allow mic access and try again.')
    }
  }

  return (
    <div className="rounded-2xl bg-orange-50 p-5 text-center space-y-4">
      {voice && <audio controls src={url} className="w-full" />}
      {recording ? (
        <button type="button" onClick={() => rec.current.stop()} className="inline-flex items-center gap-2 rounded-full bg-red-600 px-6 py-3 font-semibold text-white animate-pulse">
          <Square size={18} /> Stop recording
        </button>
      ) : voice ? (
        <button type="button" onClick={() => setVoice(null)} className="inline-flex items-center gap-2 text-sm text-red-700">
          <Trash2 size={16} /> Delete and record again
        </button>
      ) : (
        <button type="button" onClick={start} className="inline-flex items-center gap-2 rounded-full bg-pink-700 px-6 py-3 font-semibold text-white">
          <Mic size={18} /> Record
        </button>
      )}
    </div>
  )
}

export default function CreateWish() {
  const [form, setForm] = useState(loadDraft)
  const [step, setStep] = useState(0)
  const [photo, setPhoto] = useState(null)
  const [voice, setVoice] = useState(null)
  const [recording, setRecording] = useState(false)
  const [preview, setPreview] = useState(null)
  const [loading, setLoading] = useState(false)
  const [link, setLink] = useState('')
  const [copied, setCopied] = useState(false)
  const [error, setError] = useState('')
  const [confirmReset, setConfirmReset] = useState(false)
  const [resetKey, setResetKey] = useState(0)

  useEffect(() => {
    try { localStorage.setItem(DRAFT, JSON.stringify(form)) } catch {}
  }, [form])

  // Cancel the "Clear everything?" prompt whenever the step changes
  useEffect(() => { setConfirmReset(false) }, [step])

  const photoUrl = useMemo(() => photo && URL.createObjectURL(photo), [photo])
  useEffect(() => () => { photoUrl && URL.revokeObjectURL(photoUrl) }, [photoUrl])

  const update = (k, v) => setForm((f) => ({ ...f, [k]: v }))
  const input = 'w-full rounded-2xl border-2 border-orange-200 bg-white px-5 py-4 text-lg outline-none focus:border-pink-400'
  const today = new Date().toLocaleDateString('en-CA')

  function pickRelation(r) {
    setForm((f) => ({ ...f, relation: r, wishes: f.relation === r && f.wishes.length ? f.wishes : [...WISHES[groupOf(r)]] }))
  }

  function choosePhoto(e) {
    const f = e.target.files[0]
    if (!f) return
    if (f.size > 5 * 1024 * 1024) return setError('Please choose a photo under 5 MB.')
    setError('')
    setPhoto(f)
  }

  const steps = [
    { icon: '🎨', title: 'Pick a look for the surprise', sub: 'Same party, three moods.', ok: true,
      body: (
        <div className="space-y-3">
          {Object.entries(THEMES).map(([k, t]) => (
            <button type="button" key={k} onClick={() => update('theme', k)}
              className={`flex w-full items-center gap-4 rounded-3xl border-2 p-3 text-left transition ${form.theme === k ? 'border-fuchsia-500 shadow-md' : 'border-orange-100'}`}>
              <span className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl text-xl" style={{ background: t.bg }}>{t.icons}</span>
              <span className="flex-1"><b className="block">{t.name}</b><span className="text-sm text-stone-500">{t.desc}</span></span>
              {form.theme === k && <Check className="text-fuchsia-500" />}
            </button>
          ))}
        </div>
      ) },
    { icon: '🎂', title: 'Whose birthday is it?', sub: 'Their name goes all through the surprise.', ok: form.receiver.trim(),
      body: <input autoFocus className={input} placeholder="e.g. Anisha" value={form.receiver} onChange={(e) => update('receiver', e.target.value)} /> },
    { icon: '💞', title: 'Who are they to you?', sub: "We'll write the wishes in the right voice.", ok: form.relation,
      body: (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {RELATIONS.map(([e, r]) => (
            <button type="button" key={r} onClick={() => pickRelation(r)}
              className={`flex items-center gap-2 rounded-2xl border-2 px-3 py-4 text-left text-sm font-medium ${form.relation === r ? 'border-fuchsia-500 bg-fuchsia-50' : 'border-orange-100 bg-white'}`}>
              <span className="text-xl">{e}</span>{r}
            </button>
          ))}
        </div>
      ) },
    { icon: '📅', title: 'When were they born?', sub: "If their birthday is in the next 60 days, they'll see a countdown first.", ok: form.dob && form.dob <= today,
      body: <DateInput key={resetKey} value={form.dob} onChange={(v) => update('dob', v)} max={today} className={input} /> },
    { icon: '📸', title: 'Add a photo of them', sub: "It's the big reveal after they unwrap their gift.", ok: true, optional: !photo,
      body: (
        <label className="flex min-h-48 cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-orange-200 bg-orange-50 p-4">
          {photoUrl
            ? <><img src={photoUrl} alt="Selected" className="max-h-56 rounded-2xl object-contain" /><span className="text-sm text-stone-500">Tap to change</span></>
            : <><Upload size={40} className="text-amber-700" /><b>Tap to add a photo</b><span className="text-sm text-stone-500">Up to 5 MB</span></>}
          <input type="file" accept="image/*" hidden onChange={choosePhoto} />
        </label>
      ) },
    { icon: '💌', title: 'Four little wishes', sub: "They tap through these like cards. Make them yours, or leave one blank to drop it.", ok: true,
      body: (
        <div className="space-y-3">
          {[0, 1, 2, 3].map((i) => (
            <textarea key={i} rows={2} maxLength={180} className={input + ' !text-base'} placeholder={`Wish ${i + 1}`} value={form.wishes[i] || ''}
              onChange={(e) => { const w = [0, 1, 2, 3].map((j) => form.wishes[j] || ''); w[i] = e.target.value; update('wishes', w) }} />
          ))}
        </div>
      ) },
    { icon: '✍️', title: 'Write your birthday letter', sub: 'It types itself out on an old-style scroll.', ok: form.message.trim(),
      body: (
        <div className="space-y-3">
          <textarea rows={6} className={input + ' !text-base'} placeholder="Dear..." value={form.message} onChange={(e) => update('message', e.target.value)} />
          <p className="text-sm text-stone-500">✨ Need a starting point? Tap one:</p>
          {LETTERS.map((l) => (
            <button type="button" key={l} onClick={() => update('message', l)} className="block w-full rounded-2xl border border-orange-200 px-4 py-2 text-left text-sm">{l}</button>
          ))}
        </div>
      ) },
    { icon: '🌟', title: 'The last line they read', sub: 'It goes on the keepsake card at the very end.', ok: true, optional: !form.lastLine.trim(),
      body: <textarea rows={3} maxLength={220} className={input} placeholder="Hope you loved your surprise." value={form.lastLine} onChange={(e) => update('lastLine', e.target.value)} /> },
    { icon: '🎙️', title: 'Add a voice note?', sub: "Hearing you say it hits different. They'll hear it at the end.", ok: !recording, optional: !voice && !recording,
      body: <VoiceRecorder voice={voice} setVoice={setVoice} onError={setError} setBusy={setRecording} /> },
    { icon: '😊', title: 'And who is it from?', sub: 'Your name signs the letter and the keepsake card.', ok: form.wisher.trim(),
      body: <input autoFocus className={input} placeholder="Your name" value={form.wisher} onChange={(e) => update('wisher', e.target.value)} /> },
    { icon: '🎁', title: 'Your surprise is ready!', sub: 'Watch it once, then create the link.', ok: !loading,
      body: (
        <button type="button" onClick={openPreview} className="flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-orange-200 bg-orange-50 py-6 font-semibold text-amber-800">
          <Eye size={22} /> Preview the surprise
        </button>
      ) },
  ]

  function buildWish(photo_url, voiceUrl) {
    return {
      wisher_name: form.wisher.trim() || 'You',
      receiver_name: form.receiver.trim() || 'Friend',
      dob: form.dob || today,
      message: form.message.trim() || LETTERS[0],
      photo_url,
      extras: { theme: form.theme, relation: form.relation, wishes: form.wishes.filter((w) => w && w.trim()), lastLine: form.lastLine.trim(), voiceUrl },
    }
  }

  function openPreview() {
    setPreview(buildWish(photoUrl, voice ? URL.createObjectURL(voice) : null))
  }
  function closePreview() {
    if (preview?.extras.voiceUrl) URL.revokeObjectURL(preview.extras.voiceUrl)
    setPreview(null)
  }

  async function upload(file, ext) {
    const path = `${crypto.randomUUID()}.${ext}`
    const { error } = await supabase.storage.from('wish-photos').upload(path, file, { contentType: file.type || undefined })
    if (error) throw error
    return supabase.storage.from('wish-photos').getPublicUrl(path).data.publicUrl
  }

  async function create() {
    setError('')
    if (!isConfigured) return setError('Supabase is not configured. Add your keys to .env.local')
    setLoading(true)
    try {
      const photo_url = photo ? await upload(photo, (photo.name.split('.').pop() || 'jpg').replace(/[^a-zA-Z0-9]/g, '')) : null
      const voiceUrl = voice ? await upload(voice, voice.type.includes('mp4') ? 'm4a' : 'webm') : null
      const { data, error } = await supabase.from('wishes').insert(buildWish(photo_url, voiceUrl)).select('id').single()
      if (error) throw error
      setLink(`${window.location.origin}/wish/${data.id}`)
    } catch (err) {
      setError(err.message || 'Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(link)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      setError('Could not copy. Press and hold the link to copy it.')
    }
  }

  function reset() {
    setForm(EMPTY)
    setPhoto(null)
    setVoice(null)
    setPreview(null)
    setLink('')
    setStep(0)
    setError('')
    setConfirmReset(false)
    setResetKey((k) => k + 1)
    try { localStorage.removeItem(DRAFT) } catch {}
  }

  // Show "Start fresh" only when there is something to clear
  const hasData =
    step > 0 || photo || voice ||
    Object.keys(EMPTY).some((k) => JSON.stringify(form[k]) !== JSON.stringify(EMPTY[k]))

  if (preview) return <ViewWish previewWish={preview} onClose={closePreview} />

  const s = steps[step]
  const last = step === steps.length - 1

  return (
    <div className="min-h-screen flex items-center justify-center p-3" style={{ background: '#fff3e6', color: '#292524' }}>
      <div className="w-full max-w-xl rounded-[2rem] bg-white p-5 sm:p-8 shadow-xl">
        {link ? (
          <div className="space-y-5 py-6 text-center">
            <div className="text-7xl">💝</div>
            <h1 className="font-serif text-3xl font-bold">Your link is ready!</h1>
            <div className="break-all rounded-2xl border-2 border-orange-200 bg-orange-50 p-4 text-sm">{link}</div>
            <button onClick={copyLink} className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-amber-700 to-rose-600 px-8 py-3 font-semibold text-white">
              {copied ? <Check size={18} /> : <Copy size={18} />} {copied ? 'Copied!' : 'Copy link'}
            </button>
            <a className="block underline text-pink-700" target="_blank" rel="noreferrer"
              href={`https://wa.me/?text=${encodeURIComponent('I made a birthday surprise for you 🎂 ' + link)}`}>Share on WhatsApp</a>
            <button onClick={reset} className="block mx-auto text-sm underline">Create another</button>
            {error && <p className="text-sm text-red-600">{error}</p>}
          </div>
        ) : (
          <>
            <div className="flex items-center gap-3">
              <button type="button" aria-label="Back" disabled={step === 0 || loading || recording}
                onClick={() => { setError(''); setStep(step - 1) }}
                className="rounded-full bg-orange-50 p-3 disabled:opacity-30"><ChevronLeft size={20} /></button>
              <div className="flex-1">
                <div className="h-2.5 overflow-hidden rounded-full bg-orange-100">
                  <div className="h-full rounded-full bg-gradient-to-r from-amber-700 to-rose-600 transition-all" style={{ width: `${((step + 1) / steps.length) * 100}%` }} />
                </div>
                <p className="mt-1 text-xs text-stone-400">Step {step + 1} of {steps.length}</p>
              </div>
              <button type="button" onClick={openPreview} disabled={!form.receiver.trim() || loading || recording}
                className="flex items-center gap-1.5 rounded-full bg-orange-50 px-3 py-2 text-sm text-amber-800 disabled:opacity-30">
                <Eye size={17} /> Preview
              </button>
            </div>
            <form onSubmit={(e) => { e.preventDefault(); if (!s.ok || recording) return; setError(''); last ? create() : setStep(step + 1) }}>
              <AnimatePresence mode="wait">
                <motion.div key={step} className="min-h-72 py-8" initial={{ opacity: 0, x: 25 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -25 }} transition={{ duration: 0.18 }}>
                  <div className="text-5xl">{s.icon}</div>
                  <h1 className="mt-3 font-serif text-2xl sm:text-3xl font-bold">{s.title}</h1>
                  <p className="mb-6 mt-2 text-stone-500">{s.sub}</p>
                  {s.body}
                </motion.div>
              </AnimatePresence>
              {error && <p className="mb-3 text-sm text-red-600">{error}</p>}
              <button disabled={!s.ok || loading}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-amber-700 to-rose-600 py-4 text-lg font-semibold text-white shadow-lg disabled:opacity-50">
                {last ? (loading ? 'Creating...' : 'Create my link 🎉') : s.optional ? 'Skip for now' : 'Continue'}
                {!last && <ChevronRight size={20} />}
              </button>
            </form>

            {hasData && (
              <div className="mt-4 text-center">
                {confirmReset ? (
                  <div className="inline-flex flex-wrap items-center justify-center gap-3 text-sm">
                    <span className="text-stone-600">Clear everything?</span>
                    <button type="button" onClick={reset} className="rounded-full bg-red-600 px-4 py-1.5 font-semibold text-white">
                      Yes, start fresh
                    </button>
                    <button type="button" onClick={() => setConfirmReset(false)} className="text-stone-500 underline">
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmReset(true)}
                    disabled={loading || recording}
                    className="inline-flex items-center gap-1.5 text-sm text-stone-500 underline disabled:opacity-30"
                  >
                    <RotateCcw size={14} /> Start fresh
                  </button>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
