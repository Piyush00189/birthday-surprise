import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { motion, AnimatePresence, MotionConfig } from 'motion/react'
import Confetti from 'react-confetti'
import { Gift, Heart } from 'lucide-react'
import { supabase } from '../lib/supabase.js'

function useWindowSize() {
  const [s, setS] = useState({ w: window.innerWidth, h: window.innerHeight })
  useEffect(() => {
    const f = () => setS({ w: window.innerWidth, h: window.innerHeight })
    window.addEventListener('resize', f)
    return () => window.removeEventListener('resize', f)
  }, [])
  return s
}

function calcAge(dob) {
  const d = new Date(dob)
  const now = new Date()
  let age = now.getFullYear() - d.getFullYear()
  const m = now.getMonth() - d.getMonth()
  if (m < 0 || (m === 0 && now.getDate() < d.getDate())) age--
  return age
}

const COLORS = ['#f472b6', '#a78bfa', '#60a5fa', '#fbbf24', '#34d399', '#fb7185']
const BALLOONS = Array.from({ length: 14 }, (_, i) => ({
  left: (i * 37) % 92,
  size: 44 + ((i * 13) % 30),
  duration: 8 + ((i * 7) % 6),
  delay: (i * 0.55) % 5,
  color: COLORS[i % COLORS.length],
}))

function Balloons({ h }) {
  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
      {BALLOONS.map((b, i) => (
        <motion.div
          key={i}
          className="absolute top-0"
          style={{ left: `${b.left}%` }}
          initial={{ y: h + 50 }}
          animate={{ y: -250, x: [0, 25, -25, 0] }}
          transition={{
            y: { duration: b.duration, delay: b.delay, repeat: Infinity, ease: 'linear' },
            x: { duration: 4, repeat: Infinity, ease: 'easeInOut' },
          }}
        >
          <svg width={b.size} height={b.size * 2.2} viewBox="0 0 60 132">
            <ellipse cx="30" cy="36" rx="28" ry="35" fill={b.color} opacity="0.9" />
            <ellipse cx="19" cy="21" rx="7" ry="12" fill="white" opacity="0.35" />
            <path d="M30 70 l-6 10 h12 z" fill={b.color} />
            <path d="M30 80 q-14 14 0 26 t0 26" fill="none" stroke="#9ca3af" strokeWidth="1.5" />
          </svg>
        </motion.div>
      ))}
    </div>
  )
}

function CakeArt({ lit, cut }) {
  const body = (
    <>
      <rect x="40" y="110" width="220" height="100" rx="14" fill="#f9a8d4" />
      <rect x="40" y="110" width="220" height="30" rx="14" fill="#fff1f2" />
      {[65, 105, 145, 185, 225].map((x) => (
        <circle key={x} cx={x + 5} cy="140" r="17" fill="#fff1f2" />
      ))}
      <rect x="40" y="175" width="220" height="10" fill="#db2777" opacity="0.5" />
    </>
  )
  const half = (side) => (
    <motion.g
      initial={false}
      animate={{ x: cut ? side * 28 : 0 }}
      transition={{ delay: 1, duration: 0.6, ease: 'easeOut' }}
      style={{ x: 0 }}
    >
      <g clipPath={`url(#half${side})`}>{body}</g>
    </motion.g>
  )
  return (
    <svg viewBox="0 0 300 240" className="w-full max-w-xs mx-auto overflow-visible">
      <defs>
        <clipPath id="half-1"><rect x="0" y="0" width="150" height="240" /></clipPath>
        <clipPath id="half1"><rect x="150" y="0" width="150" height="240" /></clipPath>
      </defs>
      <ellipse cx="150" cy="213" rx="150" ry="16" fill="#e9d5ff" />
      {half(-1)}
      {half(1)}
      <motion.g animate={{ opacity: cut ? 0 : 1 }}>
        {[95, 150, 205].map((x, i) => (
          <g key={x}>
            <rect x={x - 5} y="62" width="10" height="50" rx="4" fill={COLORS[i + 1]} />
            {lit ? (
              <motion.ellipse
                cx={x} cy="43" rx="10" ry="19" fill="#f59e0b"
                animate={{ scale: [1, 1.2, 0.9, 1.1, 1] }}
                transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.2 }}
              />
            ) : (
              <motion.circle
                cx={x} r="9" fill="#9ca3af"
                initial={{ cy: 50, opacity: 0.8 }}
                animate={{ cy: 0, opacity: 0 }}
                transition={{ duration: 1.4 }}
              />
            )}
          </g>
        ))}
      </motion.g>
      {cut && (
        <motion.g
          initial={{ y: -170, opacity: 1 }}
          animate={{ y: [-170, 25, 25, -170], opacity: [1, 1, 1, 0] }}
          transition={{ duration: 1.8, times: [0, 0.5, 0.75, 1] }}
        >
          <rect x="141" y="0" width="18" height="65" rx="8" fill="#7c2d12" />
          <path d="M137 65 h26 v105 l-26 25 z" fill="#cbd5e1" stroke="#94a3b8" strokeWidth="2" />
        </motion.g>
      )}
    </svg>
  )
}

const page = {
  initial: { opacity: 0, scale: 0.85 },
  animate: { opacity: 1, scale: 1 },
  exit: { opacity: 0, scale: 0.85 },
}
const btn = 'mt-8 rounded-full bg-pink-500 px-8 py-3 font-semibold text-white shadow-lg active:scale-95 transition'

export default function ViewWish() {
  const { id } = useParams()
  const { w, h } = useWindowSize()
  const [wish, setWish] = useState(null)
  const [notFound, setNotFound] = useState(false)
  const [step, setStep] = useState('gift') // gift → balloons → cake → wish
  const [cake, setCake] = useState('lit') // lit → blown → cut

  useEffect(() => {
    supabase
      .from('wishes')
      .select('*')
      .eq('id', id)
      .single()
      .then(({ data, error }) => {
        if (error || !data) setNotFound(true)
        else setWish(data)
      })
  }, [id])

  useEffect(() => {
    if (cake !== 'cut') return
    const t = setTimeout(() => setStep('wish'), 3800)
    return () => clearTimeout(t)
  }, [cake])

  if (notFound)
    return <div className="min-h-screen flex items-center justify-center text-lg">This wish link doesn't exist 😢</div>
  if (!wish)
    return <div className="min-h-screen flex items-center justify-center">Loading...</div>

  const age = calcAge(wish.dob)
  const replay = () => {
    setCake('lit')
    setStep('gift')
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen flex items-center justify-center p-4 overflow-hidden">
        {step !== 'gift' && <Balloons h={h} />}
        {(cake === 'cut' || step === 'wish') && (
          <Confetti width={w} height={h} numberOfPieces={250} style={{ position: 'fixed', pointerEvents: 'none' }} />
        )}

        <AnimatePresence mode="wait">
          {step === 'gift' && (
            <motion.div key="gift" {...page} className="text-center">
              <p className="font-script text-2xl text-pink-600 mb-6">
                {wish.wisher_name} has a surprise for you…
              </p>
              <motion.button
                onClick={() => setStep('balloons')}
                animate={{ y: [0, -15, 0], rotate: [0, -5, 5, 0] }}
                transition={{ repeat: Infinity, duration: 1.6 }}
                className="text-pink-500"
                aria-label="Open gift"
              >
                <Gift size={120} />
              </motion.button>
              <p className="mt-4 text-sm text-fuchsia-900/70">Tap the gift to open 🎁</p>
            </motion.div>
          )}

          {step === 'balloons' && (
            <motion.div key="balloons" {...page} className="relative text-center rounded-3xl bg-white/80 backdrop-blur p-8 shadow-2xl">
              <h1 className="font-script text-4xl text-pink-600">Happy Birthday</h1>
              <h2 className="mt-3 text-3xl font-semibold">{wish.receiver_name} 🎉</h2>
              <p className="mt-4">Your cake is waiting...</p>
              <button className={btn} onClick={() => setStep('cake')}>See my cake 🎂</button>
            </motion.div>
          )}

          {step === 'cake' && (
            <motion.div key="cake" {...page} className="relative w-full max-w-md text-center rounded-3xl bg-white/80 backdrop-blur p-6 shadow-2xl">
              <h2 className="font-script text-3xl text-pink-600 mb-4">
                {cake === 'lit' && 'Make a wish ✨'}
                {cake === 'blown' && "Now let's cut the cake!"}
                {cake === 'cut' && 'Yayyy! 🥳'}
              </h2>
              <CakeArt lit={cake === 'lit'} cut={cake === 'cut'} />
              {cake === 'lit' && <button className={btn} onClick={() => setCake('blown')}>Blow the candles 🌬️</button>}
              {cake === 'blown' && <button className={btn} onClick={() => setCake('cut')}>Cut the cake 🔪</button>}
            </motion.div>
          )}

          {step === 'wish' && (
            <motion.div key="wish" {...page} className="relative w-full max-w-md rounded-3xl bg-white/85 backdrop-blur p-8 text-center shadow-2xl">
              <h1 className="font-script text-4xl text-pink-600">Happy Birthday!</h1>
              <h2 className="text-2xl font-semibold mt-2">{wish.receiver_name}</h2>
              {age > 0 && age < 120 && (
                <p className="inline-block mt-3 rounded-full bg-pink-100 px-4 py-1 text-sm">
                  🎈 Celebrating {age} wonderful years 🎈
                </p>
              )}
              {wish.photo_url && (
                <img src={wish.photo_url} alt="Birthday" className="mx-auto mt-5 h-40 w-40 rounded-full object-cover border-4 border-pink-300" />
              )}
              <p className="mt-5 text-fuchsia-950 whitespace-pre-wrap">{wish.message}</p>
              <p className="mt-6 flex items-center justify-center gap-2 font-script text-pink-600">
                <Heart size={16} className="fill-pink-500" /> With love, {wish.wisher_name}
              </p>
              <button className={btn} onClick={replay}>Watch again 🔁</button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  )
}