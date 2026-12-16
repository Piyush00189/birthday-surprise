import { useEffect, useRef, useState } from 'react'
import { useParams } from 'react-router-dom'
import { motion, AnimatePresence, MotionConfig } from 'motion/react'
import Confetti from 'react-confetti'
import { supabase } from '../lib/supabase.js'

export const THEMES = {
  pastel: { name: 'Pastel Party', desc: 'Soft pinks and a cute party', icons: '🎈🧸🎂',
    bg: 'linear-gradient(#ffe4ef, #fbc6de)', text: '#9f1239', sub: '#be3a68', accent: 'linear-gradient(90deg,#e11d48,#ec4899)' },
  midnight: { name: 'Midnight Gold', desc: 'A starry night with warm gold', icons: '✨🥂🌙',
    bg: 'linear-gradient(#120b2e, #33184d)', text: '#fde68a', sub: '#e9d5a7', accent: 'linear-gradient(90deg,#b45309,#d97706)' },
  garden: { name: 'Garden Fresh', desc: 'Mint, flowers and butterflies', icons: '🌷🦋🧁',
    bg: 'linear-gradient(#ecfdf5, #c7f0df)', text: '#065f46', sub: '#2f7d65', accent: 'linear-gradient(90deg,#059669,#0d9488)' },
}

const COLORS = ['#ff8fb1', '#ffc861', '#7fd6f5', '#c9a7f5', '#8fe0c0', '#ff9f80', '#ff8fb1', '#ffc861', '#7fd6f5']
const serif = { fontFamily: "'Playfair Display', Georgia, serif" }
const script = { fontFamily: "'Dancing Script', cursive" }

function calcAge(dob) {
  const d = new Date(dob + 'T00:00'), now = new Date()
  let age = now.getFullYear() - d.getFullYear()
  const m = now.getMonth() - d.getMonth()
  if (m < 0 || (m === 0 && now.getDate() < d.getDate())) age--
  return age
}

function nextBirthday(dob) {
  if (!dob) return null
  const d = new Date(dob + 'T00:00'), now = new Date()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  let t = new Date(now.getFullYear(), d.getMonth(), d.getDate())
  if (t < today) t = new Date(now.getFullYear() + 1, d.getMonth(), d.getDate())
  const days = Math.round((t - today) / 864e5)
  return days > 0 && days <= 60 ? t : null
}

function useWindowSize() {
  const [s, setS] = useState({ w: window.innerWidth, h: window.innerHeight })
  useEffect(() => {
    const f = () => setS({ w: window.innerWidth, h: window.innerHeight })
    window.addEventListener('resize', f)
    return () => window.removeEventListener('resize', f)
  }, [])
  return s
}

function Title({ children, sub }) {
  return (
    <>
      <h1 className="text-3xl sm:text-4xl font-bold italic" style={serif}>{children}</h1>
      {sub && <p className="mt-2" style={{ color: 'var(--sub)' }}>{sub}</p>}
    </>
  )
}

function Btn({ children, ...p }) {
  return (
    <button {...p} style={{ background: 'var(--accent)' }}
      className="mt-8 rounded-full px-9 py-3 font-semibold text-white shadow-lg active:scale-95 transition">
      {children}
    </button>
  )
}

function Floaters({ h }) {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {['💗', '🌸', '🎈', '💖', '✨', '❤️', '🎈', '💕'].map((e, i) => (
        <motion.span key={i} className="absolute top-0 text-2xl opacity-70"
          style={{ left: `${(i * 29 + 5) % 92}%` }}
          initial={{ y: h + 60 }} animate={{ y: -60, rotate: [0, 20, -20, 0] }}
          transition={{ duration: 10 + (i % 5) * 2, delay: i * 0.8, repeat: Infinity, ease: 'linear' }}>
          {e}
        </motion.span>
      ))}
    </div>
  )
}

function Countdown({ target, name, onDone }) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [])
  const s = Math.max(0, Math.floor((target - now) / 1000))
  const parts = [['DAYS', Math.floor(s / 86400)], ['HRS', Math.floor(s / 3600) % 24], ['MIN', Math.floor(s / 60) % 60], ['SEC', s % 60]]
  return (
    <div>
      <div className="text-7xl mb-4">⏳</div>
      <Title sub="Your big day is counting down. Want a sneak peek now?">Almost time, {name}…</Title>
      <div className="mt-7 flex justify-center gap-2">
        {parts.map(([l, v]) => (
          <div key={l} className="w-[72px] rounded-2xl bg-white/90 py-4 text-rose-900 shadow">
            <div className="text-3xl font-extrabold">{String(v).padStart(2, '0')}</div>
            <div className="text-[10px] tracking-widest opacity-60">{l}</div>
          </div>
        ))}
      </div>
      <Btn onClick={onDone}>Peek early 👀</Btn>
    </div>
  )
}

function PartyArt() {
  const line = '#5b4036'
  const hat = (x, c) => (
    <g stroke={line} strokeWidth="3" strokeLinejoin="round">
      <path d={`M${x - 26} 126 L${x} 66 L${x + 26} 126 Z`} fill={c} />
      <circle cx={x} cy="62" r="10" fill="#ffc861" />
    </g>
  )
  const cheeks = (x) => (
    <g fill="#f79aa5" opacity=".75"><circle cx={x - 31} cy="178" r="10" /><circle cx={x + 31} cy="178" r="10" /></g>
  )
  return (
    <svg viewBox="0 0 400 300" className="w-full max-w-sm mx-auto" aria-hidden="true">
      <path d="M10 15 Q200 70 390 15" fill="none" stroke="#a34a6c" strokeWidth="4" />
      {COLORS.slice(0, 8).map((c, i) => {
        const x = 18 + i * 47, t = (x - 10) / 380, y = 15 + 110 * t * (1 - t)
        return <path key={i} d={`M${x} ${y} h34 l-17 40 z`} fill={c} stroke="#a34a6c" strokeWidth="2.5" />
      })}
      <motion.g animate={{ y: [0, -7, 0] }} transition={{ duration: 1.8, repeat: Infinity }}>
        <g stroke={line} strokeWidth="3">
          <rect x="32" y="200" width="100" height="92" rx="38" fill="#c08457" />
          <circle cx="36" cy="120" r="22" fill="#b0754a" /><circle cx="128" cy="120" r="22" fill="#b0754a" />
          <circle cx="82" cy="160" r="60" fill="#c08457" />
        </g>
        {hat(82, '#ff8fb1')}
        <g fill={line}><circle cx="63" cy="157" r="6" /><circle cx="101" cy="157" r="6" /></g>
        {cheeks(82)}
        <path d="M70 182 q12 14 24 0" fill="none" stroke={line} strokeWidth="3" strokeLinecap="round" />
      </motion.g>
      <motion.g animate={{ y: [0, -7, 0] }} transition={{ duration: 1.8, repeat: Infinity, delay: 0.9 }}>
        <g stroke={line} strokeWidth="3" fill="#fffaf5">
          <ellipse cx="270" cy="98" rx="17" ry="50" transform="rotate(-25 270 98)" />
          <ellipse cx="366" cy="98" rx="17" ry="50" transform="rotate(25 366 98)" />
          <rect x="268" y="200" width="100" height="92" rx="38" />
          <circle cx="318" cy="160" r="60" />
        </g>
        {hat(318, '#7fd6f5')}
        <g fill="none" stroke={line} strokeWidth="4" strokeLinecap="round"><path d="M289 160 q10 -14 20 0" /><path d="M327 160 q10 -14 20 0" /><path d="M306 182 q12 14 24 0" /></g>
        {cheeks(318)}
      </motion.g>
      <g stroke={line} strokeWidth="3">
        <ellipse cx="200" cy="286" rx="82" ry="12" fill="#fff" />
        <rect x="132" y="224" width="136" height="60" rx="8" fill="#ffd0df" />
        <rect x="150" y="174" width="100" height="50" rx="8" fill="#fff0f5" />
        <rect x="194" y="128" width="12" height="46" rx="4" fill="#fff" />
      </g>
      <motion.ellipse cx="200" cy="107" rx="11" ry="19" fill="#ffb020"
        animate={{ scale: [1, 1.2, 0.9, 1] }} transition={{ duration: 0.9, repeat: Infinity }} />
    </svg>
  )
}

function Balloons({ onDone }) {
  const [popped, setPopped] = useState([])
  const all = popped.length === 9
  return (
    <div>
      <Title sub={`${popped.length} of 9 popped`}>{all ? 'You got them all! 🎉' : 'Pop them all! 🎈'}</Title>
      <div className="mx-auto mt-6 grid max-w-xs grid-cols-3 gap-2">
        {COLORS.map((c, i) => popped.includes(i) ? (
          <motion.span key={i} className="flex h-28 items-center justify-center text-4xl"
            initial={{ scale: 0.3 }} animate={{ scale: 1.3, opacity: 0.25 }}>💥</motion.span>
        ) : (
          <motion.button key={i} aria-label={`Balloon ${i + 1}`}
            onClick={() => { setPopped((p) => p.includes(i) ? p : [...p, i]); navigator.vibrate?.(40) }}
            animate={{ y: [0, -10, 0] }} transition={{ duration: 2 + (i % 3) * 0.4, repeat: Infinity }}>
            <svg viewBox="0 0 60 110" className="mx-auto h-28">
              <ellipse cx="30" cy="38" rx="28" ry="36" fill={c} />
              <ellipse cx="19" cy="23" rx="7" ry="12" fill="#fff" opacity=".4" />
              <path d="M30 73 l-7 10 h14 z" fill={c} />
              <path d="M30 83 q12 12 0 25" fill="none" stroke="#b05f80" strokeWidth="2" />
            </svg>
          </motion.button>
        ))}
      </div>
      {all && <Btn onClick={onDone}>Read your wishes 💌</Btn>}
    </div>
  )
}

function WishCards({ wishes, onDone }) {
  const [i, setI] = useState(0)
  const done = i >= wishes.length
  return (
    <div>
      <Title sub={done ? "That's all of them 🤍" : 'Tap the card to read the next one'}>A few words for you 💌</Title>
      {done ? (
        <>
          <div className="my-12 text-8xl">🤍</div>
          <Btn onClick={onDone}>Time for cake 🎂</Btn>
        </>
      ) : (
        <div className="relative mx-auto mt-10 h-56 max-w-sm">
          {wishes.length - i > 1 && <div className="absolute inset-0 translate-y-3 rounded-3xl bg-white/60" />}
          <AnimatePresence>
            <motion.button key={i} onClick={() => setI(i + 1)}
              initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1, rotate: -3 }}
              exit={{ x: -350, opacity: 0, rotate: -20 }}
              className="absolute inset-0 flex items-center justify-center rounded-3xl bg-white p-6 text-xl font-semibold italic text-rose-900 shadow-xl"
              style={serif}>
              <span className="break-words min-w-0">{wishes[i]}</span>
              <span className="absolute bottom-3 right-5 text-xs not-italic text-rose-400">
                {wishes.length - i - 1 > 0 ? `${wishes.length - i - 1} MORE` : 'LAST ONE'}
              </span>
            </motion.button>
          </AnimatePresence>
        </div>
      )}
    </div>
  )
}

function CakeScene({ name, onDone, setDark, celebrate }) {
  const [out, setOut] = useState([])
  const [phase, setPhase] = useState('candles') // candles → dark → ready → cut
  const all = out.length === 5
  useEffect(() => {
    if (!all) return
    const t = setTimeout(() => { setPhase('dark'); setDark(true); celebrate(true) }, 700)
    return () => clearTimeout(t)
  }, [all])
  const cut = phase === 'cut'
  const body = (
    <g stroke="#a34a6c" strokeWidth="3">
      <rect x="65" y="125" width="170" height="80" rx="8" fill="#fff0f5" />
      <rect x="65" y="125" width="170" height="24" rx="8" fill="#ff8fb1" />
      <rect x="35" y="195" width="230" height="90" rx="8" fill="#ffd0df" />
      <rect x="35" y="195" width="230" height="26" rx="8" fill="#ff8fb1" />
      <g stroke="none" fontWeight="700" textAnchor="middle" fill="#c0266d" style={serif}>
        <text x="150" y="185" fontSize="28" letterSpacing="5">HAPPY</text>
        <text x="150" y="262" fontSize="29" letterSpacing="4">BIRTHDAY</text>
      </g>
    </g>
  )
  const half = (side) => (
    <motion.g initial={false} style={{ x: 0 }}
      animate={{ x: cut ? side * 26 : 0 }} transition={{ delay: 1, duration: 0.6 }}>
      <g clipPath={`url(#cakehalf${side})`}>{body}</g>
    </motion.g>
  )
  return (
    <div>
      {phase === 'candles' && <Title sub="Tap each candle to blow it out 💨">Make a wish, {name}</Title>}
      {phase === 'dark' && <Title sub="Close your eyes. It already came true. 🤍">Your wish is on its way ✨</Title>}
      {phase === 'ready' && <Title sub="One more job...">Now cut your cake!</Title>}
      {cut && <Title>Yayyy! 🥳</Title>}
      <svg viewBox="0 0 300 310" className="mx-auto mt-2 w-full max-w-xs overflow-visible">
        <defs>
          <clipPath id="cakehalf-1"><rect x="0" y="0" width="150" height="310" /></clipPath>
          <clipPath id="cakehalf1"><rect x="150" y="0" width="150" height="310" /></clipPath>
        </defs>
        <ellipse cx="150" cy="288" rx="150" ry="17" fill="#fffaf5" stroke="#a34a6c" strokeWidth="3" />
        {half(-1)}{half(1)}
        {!cut && phase !== 'ready' && [90, 120, 150, 180, 210].map((x, i) => (
          <g key={x} role="button" aria-label={`Candle ${i + 1}`} style={{ cursor: 'pointer' }}
            onClick={() => setOut((o) => o.includes(i) ? o : [...o, i])}>
            <rect x={x - 15} y="15" width="30" height="110" fill="transparent" />
            <rect x={x - 6} y="68" width="12" height="57" rx="4" fill="#ff8fb1" stroke="#a34a6c" strokeWidth="2" />
            {out.includes(i) ? (
              <motion.circle cx={x} r="9" fill="#9ca3af" initial={{ cy: 55, opacity: 0.8 }}
                animate={{ cy: 5, opacity: 0 }} transition={{ duration: 1.3 }} />
            ) : (
              <motion.ellipse cx={x} cy="48" rx="10" ry="19" fill="#ffb020"
                animate={{ scale: [1, 1.2, 0.9, 1] }} transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.15 }} />
            )}
          </g>
        ))}
        {cut && (
          <motion.g initial={{ y: -200 }} animate={{ y: [-200, 75, 75, -200], opacity: [1, 1, 1, 0] }}
            transition={{ duration: 1.8, times: [0, 0.5, 0.75, 1] }}>
            <rect x="141" y="0" width="18" height="70" rx="8" fill="#7c2d12" />
            <path d="M137 70 h26 v115 l-26 25 z" fill="#cbd5e1" stroke="#94a3b8" strokeWidth="2" />
          </motion.g>
        )}
      </svg>
      {phase === 'dark' && <Btn onClick={() => { setDark(false); celebrate(false); setPhase('ready') }}>Turn the lights on 💡</Btn>}
      {phase === 'ready' && <Btn onClick={() => { setPhase('cut'); celebrate(true) }}>Cut the cake 🔪</Btn>}
      {cut && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 2 }}>
          <Btn onClick={() => { celebrate(false); onDone() }}>One more thing 🎁</Btn>
        </motion.div>
      )}
    </div>
  )
}

function GiftBox({ photo, onDone }) {
  const [open, setOpen] = useState(false)
  return open ? (
    <motion.div initial={{ scale: 0, rotate: -15 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring' }}>
      <Title>{photo ? 'Look who it is! 💖' : 'All the love in the world 💖'}</Title>
      {photo
        ? <img src={photo} alt="Birthday" className="mx-auto mt-6 aspect-square w-64 rounded-3xl border-8 border-white object-cover shadow-2xl" />
        : <div className="my-10 text-9xl">💝</div>}
      <Btn onClick={onDone}>Read your letter 📜</Btn>
    </motion.div>
  ) : (
    <div>
      <Title sub="Something was left here for you.">One more thing...</Title>
      <motion.button aria-label="Unwrap gift" onClick={() => setOpen(true)} className="my-8 text-9xl"
        animate={{ y: [0, -15, 0], rotate: [0, -6, 6, 0] }} transition={{ duration: 1.6, repeat: Infinity }}>🎁</motion.button>
      <p className="tracking-[.4em] text-sm" style={{ color: 'var(--sub)' }}>TAP TO UNWRAP</p>
    </div>
  )
}

function Letter({ text, from, onDone }) {
  const chars = Array.from(text || '')
  const [n, setN] = useState(0)
  useEffect(() => {
    const t = setInterval(() => setN((v) => Math.min(v + 1, chars.length)), 35)
    return () => clearInterval(t)
  }, [chars.length])
  return (
    <div onClick={() => setN(chars.length)}>
      <div className="h-5 rounded-md bg-amber-800 shadow" />
      <div className="mx-3 bg-gradient-to-b from-amber-50 to-amber-100 px-6 py-9 text-stone-800 shadow-xl">
        <p className="text-[10px] tracking-[.35em] text-amber-800/60">A DECREE OF CELEBRATION</p>
        <h1 className="mt-3 text-3xl font-bold italic text-red-900" style={serif}>Happy Birthday!</h1>
        <p className="mt-6 min-h-24 whitespace-pre-wrap break-words text-left text-lg leading-loose" style={serif}>{chars.slice(0, n).join('')}</p>
        <p className="mt-6 text-[10px] tracking-[.35em] text-amber-800/60">SEALED BY</p>
        <p className="text-4xl text-red-900" style={script}>{from}</p>
        <div className="mx-auto mt-3 flex h-16 w-16 items-center justify-center rounded-full bg-red-800 text-2xl font-bold text-red-100 shadow-md" style={serif}>
          {Array.from(from || '♥')[0].toUpperCase()}
        </div>
      </div>
      <div className="h-5 rounded-md bg-amber-800 shadow" />
      <Btn onClick={onDone}>One last thing 🤍</Btn>
    </div>
  )
}

function Keepsake({ wish, x, onReplay }) {
  const date = wish.dob && new Date(wish.dob + 'T00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'long' })
  const age = wish.dob ? calcAge(wish.dob) : 0
  return (
    <div>
      <h1 className="text-4xl sm:text-5xl" style={script}>Lots of love for you</h1>
      <div className="mt-6 -rotate-1 overflow-hidden rounded-3xl bg-white text-stone-700 shadow-2xl">
        {wish.photo_url
          ? <img src={wish.photo_url} alt="Birthday" className="aspect-square w-full object-cover" />
          : <div className="flex h-52 items-center justify-center bg-stone-50 text-8xl">❤️</div>}
        <div className="p-6">
          <h2 className="text-2xl font-bold italic text-rose-600" style={serif}>Happy Birthday, {wish.receiver_name}!</h2>
          {date && <p className="mt-1 text-xs tracking-widest text-stone-400">🎂 {date.toUpperCase()}{age > 0 && age < 120 ? ` · ${age} YEARS` : ''}</p>}
          <p className="mt-4 break-words" style={serif}>{x.lastLine || 'Hope you loved your surprise.'}</p>
          {x.voiceUrl && <audio controls src={x.voiceUrl} className="mt-4 w-full" />}
          <div className="mx-auto my-4 h-px w-40 bg-stone-200" />
          <p className="text-[10px] tracking-[.3em] text-stone-400">WITH LOVE,</p>
          <p className="text-3xl text-rose-600" style={script}>{wish.wisher_name}</p>
        </div>
      </div>
      <Btn onClick={onReplay}>Watch again 🔁</Btn>
    </div>
  )
}

function Surprise({ wish, onClose }) {
  const { w, h } = useWindowSize()
  const x = wish.extras || {}
  const t = THEMES[x.theme] || THEMES.pastel
  const [target] = useState(() => nextBirthday(wish.dob))
  const [step, setStep] = useState(target ? 'countdown' : 'cover')
  const [dark, setDark] = useState(false)
  const [party, setParty] = useState(false)
  const box = useRef(null)
  useEffect(() => { box.current?.scrollTo(0, 0) }, [step])

  let wishes = (x.wishes || []).filter((s) => s && s.trim())
  if (!wishes.length) wishes = [wish.message]

  const screens = {
    countdown: <Countdown target={target} name={wish.receiver_name} onDone={() => setStep('cover')} />,
    cover: (
      <div>
        <PartyArt />
        <h1 className="mt-4 break-words text-5xl font-bold italic" style={serif}>Happy Birthday, {wish.receiver_name}!</h1>
        <p className="mt-4 text-lg italic" style={{ ...serif, color: 'var(--sub)' }}>
          {x.relation && x.relation !== 'Someone else' ? `For the world's best ${x.relation.toLowerCase()} ✨` : 'For someone very special ✨'}
        </p>
        <Btn onClick={() => setStep('balloons')}>Let's celebrate 🎉</Btn>
      </div>
    ),
    balloons: <Balloons onDone={() => setStep('wishes')} />,
    wishes: <WishCards wishes={wishes} onDone={() => setStep('cake')} />,
    cake: <CakeScene name={wish.receiver_name} setDark={setDark} celebrate={setParty} onDone={() => setStep('gift')} />,
    gift: <GiftBox photo={wish.photo_url} onDone={() => setStep('letter')} />,
    letter: <Letter text={wish.message} from={wish.wisher_name} onDone={() => setStep('keepsake')} />,
    keepsake: <Keepsake wish={wish} x={x} onReplay={() => setStep('cover')} />,
  }

  return (
    <MotionConfig reducedMotion="user">
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Dancing+Script:wght@500;700&family=Playfair+Display:ital,wght@0,600;0,700;1,600;1,700&display=swap');`}</style>
      <div className="fixed inset-0 z-50 transition-colors duration-700"
        style={{ background: dark ? '#1d1029' : t.bg, color: dark ? '#fce7f3' : t.text, '--sub': dark ? '#d8b4c8' : t.sub, '--accent': t.accent }}>
        <Floaters h={h} />
        {party && <Confetti width={w} height={h} numberOfPieces={220} style={{ position: 'absolute', pointerEvents: 'none' }} />}
        <div ref={box} className="absolute inset-0 flex overflow-y-auto overflow-x-hidden p-5">
          <AnimatePresence mode="wait">
            <motion.div key={step} className="relative m-auto w-full max-w-md py-10 text-center"
              initial={{ opacity: 0, y: 25 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -25 }}>
              {screens[step]}
            </motion.div>
          </AnimatePresence>
        </div>
        {onClose && (
          <button onClick={onClose} className="absolute right-3 top-3 rounded-full bg-black/60 px-4 py-2 text-sm text-white">
            ✕ Close preview
          </button>
        )}
      </div>
    </MotionConfig>
  )
}

export default function ViewWish({ previewWish, onClose }) {
  const { id } = useParams()
  const [wish, setWish] = useState(previewWish || null)
  const [notFound, setNotFound] = useState(false)

  useEffect(() => {
    if (previewWish) return
    supabase.from('wishes').select('*').eq('id', id).single()
      .then(({ data, error }) => {
        if (error || !data) setNotFound(true)
        else setWish(data)
      })
  }, [id, previewWish])

  if (notFound)
    return <div className="min-h-screen flex items-center justify-center text-lg">This wish link doesn't exist 😢</div>
  if (!wish)
    return <div className="min-h-screen flex items-center justify-center">Loading...</div>
  return <Surprise wish={wish} onClose={onClose} />
}